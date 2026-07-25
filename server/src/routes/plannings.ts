/**
 * @file plannings.ts
 * @description Route de gestion des planifications - Cœur du système de gestion horaire
 * 
 * Fonctionnalités principales :
 * - GET /api/plannings : Liste des planifications avec filtres
 * - POST /api/plannings : Création d'une nouvelle planification
 * - PUT /api/plannings/:id : Modification d'une planification existante
 * - PATCH /api/plannings/:id/cancel : Annulation d'une planification
 * - DELETE /api/plannings/:id : Suppression d'une planification
 * 
 * Règles métier implémentées :
 * - Anti-conflit salle : Vérifie qu'une salle n'est pas réservée 2 fois
 * - Compatibilité salle/cours : Le type de salle doit correspondre au type requis
 * - Validation des horaires : heure de fin > heure de début
 * - Statuts gérés : PLANNED, CANCELLED, TO_FIX
 * 
 * Sécurité :
 * - Middleware d'authentification requis
 * - Rôle 'ra' ou 'admin' obligatoire
 * - Validation stricte des entrées avec Zod
 * - Transactions PostgreSQL pour garantir la cohérence
 * 
 * @module plannings
 * @ingroup planning_routes
 * @{
 * @requires express
 * @requires zod
 * @requires ../db.js
 * @requires ../middleware/auth.js
 * @requires ../middleware/rbac.js
 * @requires ../services/conflictService.js
 * @requires ../utils/statusMapping.js
 */

import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { checkRoomConflict, checkProfessorConflict } from '../services/conflictService.js';
import { normalizePlanningStatus, apiStatusToDbStatus } from '../utils/statusMapping.js';

export const planningsRouter = Router();

function toInt(v: unknown) {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return Number.isInteger(n) ? n : null;
}

/**
 * Schéma de validation Zod pour les filtres de planification
 * @type {z.ZodObject}
 */
const DateFilterSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  room_id: z.coerce.number().int().positive().optional(),
  professor_id: z.coerce.number().int().positive().optional(),
});

/**
 * Route GET /api/plannings - Récupère les planifications avec filtres optionnels
 * 
 * Filtres disponibles :
 * - date : Format YYYY-MM-DD
 * - room_id : ID de la salle
 * - professor_id : ID du professeur
 * - include_cancelled : Inclure les planifications annulées (par défaut: false)
 * 
 * @route GET /api/plannings
 * @access RA uniquement
 * @param {string} req.query.date - Date de filtrage (optionnel)
 * @param {number} req.query.room_id - ID de la salle (optionnel)
 * @param {number} req.query.professor_id - ID du professeur (optionnel)
 * @param {boolean} req.query.include_cancelled - Inclure annulées (optionnel)
 * @returns {Array<Object>} 200 - Liste des planifications avec détails complets
 * @returns {Object} 400 - Paramètres invalides
 * @returns {Object} 500 - Erreur serveur
 */
planningsRouter.get('/', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  try {
    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 1 : VALIDATION DES PARAMÈTRES DE REQUÊTE AVEC ZOD
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // safeParse() valide les query parameters (req.query) contre DateFilterSchema
    // 
    // Paramètres acceptés :
    // - date : Format YYYY-MM-DD (ex: "2026-03-24") - optionnel
    // - room_id : Nombre entier positif (coercé depuis string) - optionnel
    // - professor_id : Nombre entier positif (coercé depuis string) - optionnel
    // 
    // z.coerce.number() :
    // - Convertit automatiquement les strings en nombres
    // - Utile car les query params sont toujours des strings en HTTP
    // - Exemple : "?room_id=5" devient room_id: 5 (number)
    // 
    // Validation stricte :
    // - date doit matcher le regex /^\d{4}-\d{2}-\d{2}$/ (format ISO)
    // - room_id et professor_id doivent être des entiers positifs
    const parsed = DateFilterSchema.safeParse(req.query);
    
    // Si la validation échoue, retourner 400 Bad Request
    // Ne pas révéler les détails de validation (sécurité)
    if (!parsed.success) return res.status(400).json({ message: 'Paramètres de requête invalides.' });

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 2 : EXTRACTION DES FILTRES VALIDÉS
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Destructuration des paramètres validés depuis parsed.data
    // Tous les paramètres sont optionnels (peuvent être undefined)
    const { date, room_id, professor_id } = parsed.data;

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 3 : CONSTRUCTION DYNAMIQUE DE LA REQUÊTE SQL
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Cette approche permet de construire une requête SQL flexible
    // qui s'adapte aux filtres fournis par l'utilisateur
    // 
    // Deux tableaux sont utilisés :
    // - params[] : Contient les valeurs des paramètres SQL ($1, $2, etc.)
    // - where[] : Contient les conditions WHERE sous forme de strings
    // 
    // Avantages de cette approche :
    // - Évite les injections SQL (paramètres échappés automatiquement)
    // - Permet d'ajouter/retirer des filtres facilement
    // - Maintient la lisibilité du code
    // - Optimise les performances (PostgreSQL peut réutiliser le plan d'exécution)
    const params: any[] = [];
    const where: string[] = [];

    // ═══════════════════════════════════════════════════════════════════════════
    // FILTRE 1 : DATE DE LA PLANIFICATION
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Si le paramètre 'date' est fourni, ajouter un filtre sur p.day_date
    if (date) {
      // Ajouter la valeur de la date au tableau des paramètres
      params.push(date);
      
      // Construire la condition WHERE avec le numéro de paramètre
      // params.length donne le numéro du paramètre actuel ($1, $2, etc.)
      // ::date est un cast PostgreSQL pour s'assurer du type DATE
      // 
      // Exemple : si c'est le premier paramètre, génère "p.day_date = $1::date"
      where.push(`p.day_date = $${params.length}::date`);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // FILTRE 2 : SALLE DE LA PLANIFICATION
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Si le paramètre 'room_id' est fourni, ajouter un filtre sur p.room_id
    if (room_id) {
      // Ajouter l'ID de la salle au tableau des paramètres
      params.push(room_id);
      
      // Construire la condition WHERE avec le numéro de paramètre
      // Exemple : si c'est le deuxième paramètre, génère "p.room_id = $2"
      where.push(`p.room_id = $${params.length}`);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // FILTRE 3 : PROFESSEUR AFFECTÉ À LA PLANIFICATION
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Si le paramètre 'professor_id' est fourni, filtrer sur a.professor_id
    // Note : Utilise la table 'assignments' (alias 'a') car le professeur
    //        est lié à la planification via une affectation (assignment)
    if (professor_id) {
      // Ajouter l'ID du professeur au tableau des paramètres
      params.push(professor_id);
      
      // Construire la condition WHERE avec le numéro de paramètre
      // Filtre sur la table assignments (LEFT JOIN) pour trouver les planifications
      // où ce professeur est affecté
      where.push(`a.professor_id = $${params.length}`);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // FILTRE 4 : EXCLUSION DES PLANIFICATIONS ANNULÉES (PAR DÉFAUT)
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Par défaut, les planifications annulées (status = 'CANCELLED') sont exclues
    // Sauf si le paramètre 'include_cancelled' est présent dans la query string
    // 
    // Exemple d'URL :
    // - /api/plannings → exclut les annulées
    // - /api/plannings?include_cancelled=true → inclut les annulées
    // 
    // Note : Cette condition n'utilise PAS de paramètre positionnel car
    //        'CANCELLED' est une constante (pas de risque d'injection SQL)
    if (!req.query.include_cancelled) {
      where.push(`p.status <> 'CANCELLED'`);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 4 : ASSEMBLAGE DE LA CLAUSE WHERE
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Construire la clause WHERE finale en joignant toutes les conditions avec AND
    // 
    // Exemples de résultats :
    // - Si aucun filtre : whereSql = '' (pas de WHERE)
    // - Si date seule : whereSql = 'where p.day_date = $1::date'
    // - Si date + room_id : whereSql = 'where p.day_date = $1::date and p.room_id = $2'
    // - Si tous les filtres : whereSql = 'where p.day_date = $1::date and p.room_id = $2 and a.professor_id = $3 and p.status <> 'CANCELLED''
    // 
    // where.join(' and ') :
    // - Joint toutes les conditions avec ' and '
    // - Exemple : ['cond1', 'cond2'] → 'cond1 and cond2'
    // 
    // Opérateur ternaire :
    // - Si where.length > 0 : ajouter 'where ' devant
    // - Sinon : chaîne vide (pas de WHERE dans la requête)
    const whereSql = where.length ? `where ${where.join(' and ')}` : '';

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 5 : EXÉCUTION DE LA REQUÊTE SQL AVEC JOINTURES MULTIPLES
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Cette requête SQL complexe récupère toutes les informations nécessaires
    // pour afficher une planification complète dans le calendrier
    // 
    // Structure de la requête :
    // - SELECT : Colonnes de plannings, courses, rooms, assignments, professors
    // - FROM plannings p : Table principale
    // - JOIN courses c : Récupère les détails du cours
    // - JOIN rooms r2 : Récupère les détails de la salle
    // - LEFT JOIN assignments a : Récupère l'affectation (peut être NULL si pas de prof)
    // - LEFT JOIN professors prof : Récupère les détails du professeur (peut être NULL)
    // - WHERE : Clause dynamique construite ci-dessus
    // - ORDER BY : Tri par date puis heure de début
    // 
    // Pourquoi LEFT JOIN pour assignments et professors ?
    // - Une planification peut exister sans professeur affecté
    // - LEFT JOIN retourne NULL pour les colonnes de la table jointe si pas de correspondance
    // - Permet d'afficher les planifications même sans affectation
    // 
    // Alias utilisés :
    // - p : plannings (table principale)
    // - c : courses (détails du cours)
    // - r2 : rooms (détails de la salle, r2 car 'r' est souvent utilisé pour 'result')
    // - a : assignments (affectation professeur)
    // - prof : professors (détails du professeur)
    // 
    // Colonnes retournées (dénormalisées pour performance) :
    // - Planification : id, course_id, room_id, day_date, start_time, end_time, status, created_at, created_by
    // - Cours : course_name, course_code, course_duration_minutes, course_program, course_study_level, course_required_room_type
    // - Salle : room_name, room_type, room_capacity
    // - Affectation : assignment_id, assignment_created_at
    // - Professeur : professor_id, professor_first_name, professor_last_name
    // 
    // Tri (ORDER BY) :
    // - p.day_date asc : Tri par date croissante (plus anciennes en premier)
    // - p.start_time asc : Puis par heure de début croissante
    // - Permet d'afficher les planifications dans l'ordre chronologique
    const r = await pool.query(
      `select p.id,
              p.course_id,
              c.name as course_name,
              c.code as course_code,
              c.duration_minutes as course_duration_minutes,
              c.program as course_program,
              c.study_level as course_study_level,
              c.required_room_type as course_required_room_type,
              p.room_id,
              r2.name as room_name,
              r2.type as room_type,
              r2.capacity as room_capacity,
              p.day_date,
              p.start_time,
              p.end_time,
              p.status,
              p.created_at,
              p.created_by,
              a.id as assignment_id,
              a.professor_id,
              prof.first_name as professor_first_name,
              prof.last_name as professor_last_name,
              a.created_at as assignment_created_at
       from plannings p
       join courses c on c.id = p.course_id
       join rooms r2 on r2.id = p.room_id
       left join assignments a on a.planning_id = p.id
       left join professors prof on prof.id = a.professor_id
       ${whereSql}
       order by p.day_date asc, p.start_time asc`,
      params
    );

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 6 : RETOUR DE LA RÉPONSE JSON
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // r.rows contient un tableau d'objets représentant les planifications
    // Chaque objet contient toutes les colonnes sélectionnées dans le SELECT
    // 
    // Format de retour (exemple) :
    // [
    //   {
    //     id: 1,
    //     course_id: 5,
    //     course_name: "Mathématiques",
    //     course_code: "MATH101",
    //     room_id: 3,
    //     room_name: "Salle A101",
    //     day_date: "2026-03-24",
    //     start_time: "09:00:00",
    //     end_time: "11:00:00",
    //     status: "PLANNED",
    //     assignment_id: 10,
    //     professor_id: 2,
    //     professor_first_name: "Jean",
    //     professor_last_name: "Dupont",
    //     ...
    //   },
    //   ...
    // ]
    return res.json(r.rows);
    
  } catch (err: any) {
    // ═══════════════════════════════════════════════════════════════════════════
    // GESTION DES ERREURS
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Log l'erreur complète dans la console pour le débogage
    // Préfixe avec [GET /api/plannings] pour identifier la route dans les logs
    // eslint-disable-next-line no-console
    console.error('[GET /api/plannings] ERROR:', err);
    
    // Retourne un message générique au client (sécurité)
    // Ne pas révéler les détails de l'erreur (structure DB, etc.)
    // Status 500 Internal Server Error
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Schéma de validation Zod pour création de planification
 * @type {z.ZodObject}
 */
const CreatePlanningSchema = z.object({
  courseId: z.coerce.number().int().positive(),
  roomId: z.coerce.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  endTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  status: z.string().optional(),
});

/**
 * Schéma de validation Zod pour modification de planification
 * @type {z.ZodObject}
 */
const UpdatePlanningSchema = z.object({
  courseId: z.coerce.number().int().positive(),
  roomId: z.coerce.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  endTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  status: z.string().optional(),
});

/**
 * @brief Crée une nouvelle planification de cours
 * 
 * @description
 * Endpoint pour planifier un cours dans une salle à une date et heure précises.
 * Effectue toutes les validations métier avant insertion en base de données.
 * 
 * Règles métier vérifiées :
 * 1. Validation Zod du payload (tous champs requis)
 * 2. Heure de fin strictement supérieure à heure de début
 * 3. Le cours existe et n'est pas archivé
 * 4. La salle existe et n'est pas archivée
 * 5. Type de salle compatible avec le cours (classe vs labo)
 * 6. Pas de conflit de salle (pas de double réservation sur le créneau)
 * 7. Insertion avec status 'PLANNED' par défaut
 * 
 * @route POST /api/plannings
 * @access Authentifié avec rôle 'ra' uniquement
 * 
 * @param {Object} req.body - Données de la planification
 * @param {number} req.body.courseId - ID du cours
 * @param {number} req.body.roomId - ID de la salle
 * @param {string} req.body.date - Date au format 'YYYY-MM-DD'
 * @param {string} req.body.startTime - Heure début 'HH:MM'
 * @param {string} req.body.endTime - Heure fin 'HH:MM'
 * 
 * @returns {Planning} 201 - Planification créée
 * @returns {ErrorResponse} 400 - Payload invalide ou horaires invalides
 * @returns {ErrorResponse} 404 - Cours ou salle introuvable/archivé
 * @returns {ErrorResponse} 409 - Incompatibilité salle/cours ou conflit de salle
 * @returns {ErrorResponse} 500 - Erreur serveur
 * 
 * @example
 * // REQUÊTE CURL - Créer une planification
 * curl -X POST http://localhost:3001/api/plannings \
 *   -H "Content-Type: application/json" \
 *   -H "Authorization: Bearer eyJhbGc..." \
 *   -d '{
 *     "courseId": 3,
 *     "roomId": 7,
 *     "date": "2026-04-25",
 *     "startTime": "09:00",
 *     "endTime": "11:00"
 *   }'
 * 
 * @example
 * // RÉPONSE 201 Created
 * {
 *   "id": 45,
 *   "course_id": 3,
 *   "room_id": 7,
 *   "day_date": "2026-04-25",
 *   "start_time": "09:00:00",
 *   "end_time": "11:00:00",
 *   "status": "PLANNED",
 *   "created_at": "2026-04-20T14:30:00.000Z"
 * }
 * 
 * @example
 * // RÉPONSE 409 Conflict - Salle déjà réservée
 * {
 *   "message": "La salle est déjà réservée sur ce créneau."
 * }
 * 
 * @example
 * // RÉPONSE 409 Conflict - Type de salle incompatible
 * {
 *   "message": "Ce cours nécessite une salle de type 'labo' mais la salle est de type 'classe'."
 * }
 * 
 * @example
 * // RÉPONSE 400 Bad Request - Heure fin avant heure début
 * {
 *   "message": "L'heure de fin doit être après l'heure de début."
 * }
 * 
 * @example
 * // UTILISATION FRONTEND (React)
 * async function createPlanning(data) {
 *   const res = await fetch('/api/plannings', {
 *     method: 'POST',
 *     headers: {
 *       'Content-Type': 'application/json',
 *       'Authorization': `Bearer ${token}`
 *     },
 *     body: JSON.stringify(data)
 *   });
 *   return res.json();
 * }
 * 
 * @security Nécessite JWT valide + rôle 'ra'
 * @security Transaction PostgreSQL pour atomicité
 * 
 * @see checkRoomConflict
 * @ingroup planning_routes
 */
planningsRouter.post('/', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  // ═══════════════════════════════════════════════════════════════════════════
  // ÉTAPE 1 : VALIDATION DU PAYLOAD AVEC ZOD
  // ═══════════════════════════════════════════════════════════════════════════
  // 
  // safeParse() valide le corps de la requête contre CreatePlanningSchema
  // 
  // Champs requis :
  // - courseId : ID du cours (nombre entier positif, coercé depuis string)
  // - roomId : ID de la salle (nombre entier positif, coercé depuis string)
  // - date : Date au format YYYY-MM-DD (ex: "2026-03-24")
  // - startTime : Heure de début au format HH:MM (ex: "09:00")
  // - endTime : Heure de fin au format HH:MM (ex: "11:00")
  // - status : Statut optionnel (par défaut: "planned")
  // 
  // z.coerce.number() :
  // - Convertit automatiquement les strings en nombres
  // - Utile pour les IDs qui peuvent être envoyés comme strings depuis le frontend
  const parsed = CreatePlanningSchema.safeParse(req.body);
  
  // Si la validation échoue, retourner 400 Bad Request
  // Ne pas révéler les détails de validation (sécurité)
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  // ═══════════════════════════════════════════════════════════════════════════
  // ÉTAPE 2 : EXTRACTION ET NORMALISATION DES DONNÉES
  // ═══════════════════════════════════════════════════════════════════════════
  // 
  // Destructuration des données validées
  const { courseId, roomId, date, startTime, endTime } = parsed.data;
  
  // Normalisation du statut avec apiStatusToDbStatus()
  // Cette fonction convertit le statut API (ex: "planned") en statut DB (ex: "PLANNED")
  // Par défaut, utilise "planned" si aucun statut n'est fourni
  // 
  // Mapping des statuts :
  // - "planned" → "PLANNED"
  // - "cancelled" → "CANCELLED"
  // - "needs_correction" → "TO_FIX"
  const status = apiStatusToDbStatus((parsed.data.status || 'planned') as any);

  // ═══════════════════════════════════════════════════════════════════════════
  // ÉTAPE 3 : VALIDATION MÉTIER - COHÉRENCE DES HORAIRES
  // ═══════════════════════════════════════════════════════════════════════════
  // 
  // Vérifier que l'heure de fin est après l'heure de début
  // 
  // Comparaison de strings au format HH:MM :
  // - "09:00" < "11:00" → true (valide)
  // - "11:00" >= "09:00" → true (invalide)
  // - "09:00" >= "09:00" → true (invalide, même heure)
  // 
  // Cette vérification simple fonctionne car le format HH:MM permet
  // une comparaison lexicographique correcte des heures
  if (startTime >= endTime) {
    return res.status(400).json({ message: "heure de fin doit être après heure de début" });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ÉTAPE 4 : ACQUISITION D'UNE CONNEXION POSTGRESQL DÉDIÉE
  // ═══════════════════════════════════════════════════════════════════════════
  // 
  // pool.connect() :
  // - Récupère une connexion dédiée depuis le pool de connexions
  // - Cette connexion sera utilisée pour toute la transaction
  // - Permet d'exécuter plusieurs requêtes dans une transaction atomique
  // 
  // Pourquoi une connexion dédiée ?
  // - Les transactions (BEGIN/COMMIT/ROLLBACK) nécessitent la même connexion
  // - Garantit l'isolation des opérations (ACID)
  // - Évite les problèmes de concurrence
  // 
  // IMPORTANT : La connexion DOIT être libérée avec client.release()
  //             dans le bloc finally pour éviter les fuites de connexions
  const client = await pool.connect();
  
  try {
    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 5 : DÉMARRAGE DE LA TRANSACTION POSTGRESQL
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // BEGIN :
    // - Démarre une transaction PostgreSQL
    // - Toutes les requêtes suivantes font partie de cette transaction
    // - Les modifications ne sont pas visibles par les autres connexions
    // - Les modifications peuvent être annulées avec ROLLBACK
    // - Les modifications sont validées avec COMMIT
    // 
    // Propriétés ACID :
    // - Atomicité : Tout ou rien (si une étape échoue, tout est annulé)
    // - Cohérence : La base reste dans un état cohérent
    // - Isolation : Les autres connexions ne voient pas les modifications en cours
    // - Durabilité : Une fois COMMIT, les modifications sont permanentes
    await client.query('BEGIN');

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 6 : VÉRIFICATION D'EXISTENCE DU COURS
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Vérifier que le cours existe et n'est pas archivé
    // 
    // SELECT 1 :
    // - Retourne simplement 1 si une ligne correspond
    // - Plus performant que SELECT * car ne récupère pas les données
    // - Utilisé uniquement pour vérifier l'existence
    // 
    // LIMIT 1 :
    // - Arrête la recherche dès qu'une ligne est trouvée
    // - Optimisation de performance (pas besoin de scanner toute la table)
    // 
    // rowCount :
    // - Nombre de lignes retournées par la requête
    // - 0 = cours introuvable ou archivé
    // - 1 = cours trouvé et actif
    const courseExists = await client.query('select 1 from courses where id = $1 AND is_archived = false limit 1', [courseId]);
    
    if (courseExists.rowCount === 0) {
      // ROLLBACK :
      // - Annule toutes les modifications de la transaction
      // - Libère les verrous acquis
      // - Remet la base dans l'état avant BEGIN
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Cours introuvable ou archivé.' });
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 7 : VÉRIFICATION D'EXISTENCE DE LA SALLE
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Vérifier que la salle existe et n'est pas archivée
    // FOR UPDATE : verrouille la ligne pour sérialiser les créations concurrentes sur
    // cette même salle (évite qu'une race condition ne laisse passer deux réservations
    // chevauchantes malgré checkRoomConflict).
    const roomExists = await client.query('select 1 from rooms where id = $1 AND is_archived = false limit 1 for update', [roomId]);

    if (roomExists.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Salle introuvable ou archivée.' });
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 8 : VÉRIFICATION DE COMPATIBILITÉ SALLE/COURS
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Vérifier que le type de salle correspond au type requis par le cours
    // 
    // Règle métier :
    // - Un cours de type "labo" nécessite une salle de type "labo"
    // - Un cours de type "classe" nécessite une salle de type "classe"
    // 
    // Requête SQL avec JOIN :
    // - JOIN courses c : Récupère le cours
    // - JOIN rooms r : Récupère la salle
    // - WHERE r.type = c.required_room_type : Vérifie la compatibilité
    // - AND c.is_archived = false : Exclut les cours archivés (double vérification)
    // - AND r.is_archived = false : Exclut les salles archivées (double vérification)
    // 
    // SELECT 1 + LIMIT 1 :
    // - Optimisation de performance (pas besoin de récupérer les données)
    // - Arrête dès qu'une correspondance est trouvée
    // 
    // rowCount :
    // - 0 = incompatibilité (types différents)
    // - 1 = compatibilité (types identiques)
    const compatibility = await client.query(
      `select 1
       from courses c
       join rooms r on r.id = $2
       where c.id = $1
         and r.type = c.required_room_type
         and c.is_archived = false
         and r.is_archived = false
       limit 1`,
      [courseId, roomId]
    );

    if (compatibility.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Salle incompatible avec le type de cours.' });
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 9 : VÉRIFICATION DE CONFLIT DE SALLE
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Vérifier qu'aucune autre planification n'utilise cette salle sur ce créneau
    // 
    // checkRoomConflict() :
    // - Fonction du service conflictService
    // - Vérifie si la salle est déjà réservée sur le créneau demandé
    // - Utilise l'algorithme de détection de chevauchement :
    //   (startA < endB) AND (startB < endA)
    // 
    // Paramètres :
    // - client : Connexion PostgreSQL (pour utiliser la même transaction)
    // - roomId : ID de la salle à vérifier
    // - { date, startTime, endTime } : Créneau horaire à vérifier
    // 
    // Retour :
    // - true : Conflit détecté (salle déjà occupée)
    // - false : Pas de conflit (salle disponible)
    // 
    // Pourquoi passer 'client' ?
    // - Pour que la vérification fasse partie de la transaction
    // - Garantit la cohérence (évite les race conditions)
    // - Si deux requêtes simultanées essaient de réserver la même salle,
    //   une seule réussira grâce à l'isolation de la transaction
    const hasRoomConflict = await checkRoomConflict(client, roomId, {
      date,
      startTime,
      endTime
    });

    if (hasRoomConflict) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Conflit de salle : créneau déjà occupé.' });
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 10 : RÉCUPÉRATION DE L'ID DE L'UTILISATEUR CRÉATEUR
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // req.user :
    // - Injecté par le middleware requireAuth
    // - Contient les informations de l'utilisateur authentifié
    // - Extrait du token JWT
    // 
    // req.user?.id :
    // - Optional chaining (?.) pour éviter les erreurs si req.user est undefined
    // - Normalement toujours défini car requireAuth est appliqué
    // 
    // ?? null :
    // - Nullish coalescing operator
    // - Si req.user?.id est null ou undefined, utilise null
    // - Permet de stocker null dans la base si l'ID n'est pas disponible
    const createdBy = req.user?.id ?? null;

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 11 : INSERTION DE LA PLANIFICATION EN BASE DE DONNÉES
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // INSERT INTO plannings :
    // - Crée une nouvelle ligne dans la table plannings
    // - Utilise des paramètres positionnels ($1, $2, etc.) pour la sécurité
    // 
    // Casts PostgreSQL (::type) :
    // - $3::date : Convertit la string en type DATE PostgreSQL
    // - $4::time : Convertit la string en type TIME PostgreSQL
    // - $5::time : Convertit la string en type TIME PostgreSQL
    // - Garantit le bon type de données dans la base
    // 
    // RETURNING :
    // - Retourne les données de la ligne insérée en une seule requête
    // - Évite un SELECT supplémentaire après l'INSERT
    // - Inclut les valeurs par défaut générées par PostgreSQL
    // 
    // Casts dans RETURNING (::int) :
    // - Convertit les types PostgreSQL en types JavaScript
    // - id::int : Convertit SERIAL en nombre entier
    // - course_id::int : Convertit en nombre entier
    // - room_id::int : Convertit en nombre entier
    // - created_by::int : Convertit en nombre entier
    // 
    // Colonnes retournées :
    // - id : Généré automatiquement par la séquence PostgreSQL (SERIAL)
    // - course_id, room_id : Valeurs insérées
    // - day_date : Date au format PostgreSQL DATE
    // - start_time, end_time : Heures au format PostgreSQL TIME
    // - status : Statut normalisé (PLANNED, CANCELLED, TO_FIX)
    // - created_at : Timestamp généré par DEFAULT now()
    // - created_by : ID de l'utilisateur créateur
    const insert = await client.query(
      `insert into plannings (course_id, room_id, day_date, start_time, end_time, status, created_by)
       values ($1, $2, $3::date, $4::time, $5::time, $6, $7)
       returning id::int as id,
                 course_id::int as course_id,
                 room_id::int as room_id,
                 day_date,
                 start_time,
                 end_time,
                 status,
                 created_at,
                 created_by::int as created_by`,
      [
        courseId,    // $1 : ID du cours (validé et vérifié)
        roomId,      // $2 : ID de la salle (validé et vérifié)
        date,        // $3 : Date au format YYYY-MM-DD
        startTime,   // $4 : Heure de début au format HH:MM
        endTime,     // $5 : Heure de fin au format HH:MM
        status,      // $6 : Statut normalisé (PLANNED, CANCELLED, TO_FIX)
        createdBy    // $7 : ID de l'utilisateur créateur (ou null)
      ]
    );

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 12 : VALIDATION DE LA TRANSACTION
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // COMMIT :
    // - Valide toutes les modifications de la transaction
    // - Rend les modifications permanentes et visibles par les autres connexions
    // - Libère les verrous acquis pendant la transaction
    // 
    // Si COMMIT réussit :
    // - La planification est créée avec succès
    // - Toutes les vérifications ont été respectées
    // - La base de données est dans un état cohérent
    // 
    // Si COMMIT échoue :
    // - Une exception est levée
    // - Le bloc catch effectue un ROLLBACK
    // - Aucune modification n'est appliquée
    await client.query('COMMIT');
    
    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 13 : RETOUR DE LA RÉPONSE DE SUCCÈS
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Status HTTP 201 Created :
    // - Indique qu'une nouvelle ressource a été créée avec succès
    // - Différent de 200 OK qui indique une opération réussie sans création
    // 
    // insert.rows[0] :
    // - Contient la planification créée avec toutes ses propriétés
    // - Inclut l'ID généré automatiquement
    // - Inclut les timestamps générés par PostgreSQL
    return res.status(201).json(insert.rows[0]);
    
  } catch (err: any) {
    // ═══════════════════════════════════════════════════════════════════════════
    // GESTION DES ERREURS AVEC ROLLBACK AUTOMATIQUE
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // ROLLBACK :
    // - Annule toutes les modifications de la transaction
    // - Remet la base dans l'état avant BEGIN
    // - Libère les verrous acquis
    // - Garantit qu'aucune modification partielle n'est appliquée
    // 
    // Pourquoi ROLLBACK dans le catch ?
    // - Si une erreur survient à n'importe quelle étape, tout est annulé
    // - Garantit l'atomicité de la transaction (tout ou rien)
    // - Évite les états incohérents dans la base de données
    await client.query('ROLLBACK');
    
    // Log l'erreur complète dans la console pour le débogage
    // Préfixe avec [POST /api/plannings] pour identifier la route dans les logs
    // eslint-disable-next-line no-console
    console.error('[POST /api/plannings] ERROR:', err);
    
    // Retourne un message générique au client (sécurité)
    // Ne pas révéler les détails de l'erreur (structure DB, stack trace, etc.)
    // Status 500 Internal Server Error
    return res.status(500).json({ message: 'Erreur serveur.' });
    
  } finally {
    // ═══════════════════════════════════════════════════════════════════════════
    // LIBÉRATION DE LA CONNEXION POSTGRESQL
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // client.release() :
    // - Libère la connexion et la remet dans le pool
    // - CRITIQUE : Sans release(), la connexion reste bloquée
    // - Peut causer une fuite de connexions et épuiser le pool
    // 
    // Bloc finally :
    // - S'exécute TOUJOURS, même en cas d'erreur ou de return
    // - Garantit que la connexion est toujours libérée
    // - Évite les fuites de ressources
    // 
    // Après release() :
    // - La connexion retourne dans le pool
    // - Elle peut être réutilisée par d'autres requêtes
    // - Les ressources sont libérées
    client.release();
  }
});

/**
 * Fonction de mise à jour de planification
 * Utilisée par PUT et PATCH /api/plannings/:id
 * 
 * @param {Request} req - Requête Express
 * @param {Response} res - Réponse Express
 * @returns {Promise<Response>}
 */
async function updatePlanning(req: any, res: any) {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const parsed = UpdatePlanningSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  const { courseId, roomId, date, startTime, endTime } = parsed.data;
  const status = apiStatusToDbStatus(normalizePlanningStatus(parsed.data.status));

  if (startTime >= endTime) {
    return res.status(400).json({ message: "heure de fin doit être après heure de début" });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const courseExists = await client.query('select 1 from courses where id = $1 AND is_archived = false limit 1', [courseId]);
    if (courseExists.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Cours introuvable ou archivé.' });
    }

    // FOR UPDATE : verrouille la ligne de la salle pour sérialiser les modifications
    // concurrentes visant cette même salle (voir POST /plannings pour le même pattern).
    const roomExists = await client.query('select 1 from rooms where id = $1 AND is_archived = false limit 1 for update', [roomId]);
    if (roomExists.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Salle introuvable ou archivée.' });
    }

    const compatibility = await client.query(
      `select 1
       from courses c
       join rooms r on r.id = $2
       where c.id = $1
         and r.type = c.required_room_type
         and c.is_archived = false
         and r.is_archived = false
       limit 1`,
      [courseId, roomId]
    );

    if (compatibility.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Salle incompatible avec le type de cours.' });
    }

    // Vérifier conflit de salle avec le service (en excluant la planification actuelle)
    const hasRoomConflict = await checkRoomConflict(client, roomId, {
      date,
      startTime,
      endTime
    }, id);

    if (hasRoomConflict) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Conflit de salle : créneau déjà occupé.' });
    }

    // Si un professeur est déjà affecté à cette planification, vérifier qu'il n'a pas
    // de conflit horaire sur le NOUVEAU créneau (auparavant seul le conflit de salle
    // était vérifié ici — un changement d'heure pouvait créer une double-réservation
    // du professeur sans qu'aucune erreur ne soit levée).
    const assignedProfessor = await client.query(
      `select professor_id from assignments where planning_id = $1 for update`,
      [id]
    );

    if ((assignedProfessor.rowCount ?? 0) > 0) {
      const assignedProfessorId = assignedProfessor.rows[0].professor_id;
      const hasProfessorConflict = await checkProfessorConflict(client, {
        professorId: assignedProfessorId,
        planningId: id,
        timeSlot: { date, startTime, endTime },
      });

      if (hasProfessorConflict) {
        await client.query('ROLLBACK');
        return res.status(409).json({ message: 'Conflit horaire : le professeur affecté a déjà un cours sur ce créneau.' });
      }
    }

    const result = await client.query(
      `update plannings
       set course_id = $2,
           room_id = $3,
           day_date = $4::date,
           start_time = $5::time,
           end_time = $6::time,
           status = $7
       where id = $1
         and status <> 'CANCELLED'
       returning id::int as id,
                 course_id::int as course_id,
                 room_id::int as room_id,
                 day_date,
                 start_time,
                 end_time,
                 status,
                 created_at,
                 created_by::int as created_by`,
      [id, courseId, roomId, date, startTime, endTime, status]
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification introuvable ou annulée.' });
    }

    await client.query('COMMIT');
    return res.json(result.rows[0]);
  } catch (err: any) {
    await client.query('ROLLBACK');
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  } finally {
    client.release();
  }
}

/**
 * Route PUT /api/plannings/:id - Modifie une planification
 * @route PUT /api/plannings/:id
 * @access RA uniquement
 */
planningsRouter.put('/:id', requireAuth, requireRole(['admin', 'ra']), updatePlanning);

/**
 * Route PATCH /api/plannings/:id - Modifie une planification
 * @route PATCH /api/plannings/:id
 * @access RA uniquement
 */
planningsRouter.patch('/:id', requireAuth, requireRole(['admin', 'ra']), updatePlanning);

/**
 * Route PATCH /api/plannings/:id/cancel - Annule une planification
 * 
 * Règle métier : Seules les planifications avec status = 'PLANNED' peuvent être annulées
 * 
 * @route PATCH /api/plannings/:id/cancel
 * @access RA uniquement
 * @param {number} req.params.id - ID de la planification
 * @returns {Object} 200 - Planification annulée
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Planification introuvable ou déjà annulée
 * @returns {Object} 500 - Erreur serveur
 */
planningsRouter.patch('/:id/cancel', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `update plannings
       set status = 'CANCELLED'
       where id = $1
         and status = 'PLANNED'
       returning id, status`,
      [id]
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification introuvable ou déjà annulée.' });
    }

    await client.query('COMMIT');
    return res.json(result.rows[0]);
  } catch (err: any) {
    await client.query('ROLLBACK');
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  } finally {
    client.release();
  }
});

/**
 * Route PATCH /api/plannings/:id/reactivate - Réactive une planification annulée
 * 
 * Règles métier :
 * - Seules les planifications avec status = 'CANCELLED' peuvent être réactivées
 * - Vérification de conflit de salle avant réactivation
 * 
 * @route PATCH /api/plannings/:id/reactivate
 * @access RA uniquement
 * @param {number} req.params.id - ID de la planification
 * @returns {Object} 200 - Planification réactivée
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Planification introuvable
 * @returns {Object} 409 - Planification non annulée ou conflit de salle
 * @returns {Object} 500 - Erreur serveur
 */
planningsRouter.patch('/:id/reactivate', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existing = await client.query(
      `select id, room_id, day_date, start_time, end_time, status
       from plannings
       where id = $1`,
      [id]
    );

    if (existing.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification introuvable.' });
    }

    const row = existing.rows[0] as { room_id: number; day_date: string; start_time: string; end_time: string; status: string };

    if (row.status !== 'CANCELLED') {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Seule une planification annulée peut être réactivée.' });
    }

    // FOR UPDATE : verrouille la salle avant de vérifier le conflit, pour sérialiser
    // avec toute autre création/modification concurrente visant cette même salle.
    await client.query('select 1 from rooms where id = $1 for update', [row.room_id]);

    // Vérifier conflit de salle avant réactivation
    const hasRoomConflict = await checkRoomConflict(client, row.room_id, {
      date: row.day_date,
      startTime: row.start_time,
      endTime: row.end_time
    }, id);

    if (hasRoomConflict) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Conflit de salle : créneau déjà occupé. Impossible de réactiver.' });
    }

    const result = await client.query(
      `update plannings
       set status = 'PLANNED'
       where id = $1
         and status = 'CANCELLED'
       returning id, status`,
      [id]
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification introuvable ou non annulée.' });
    }

    await client.query('COMMIT');
    return res.json(result.rows[0]);
  } catch (err: any) {
    await client.query('ROLLBACK');
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  } finally {
    client.release();
  }
});

/**
 * Route PATCH /api/plannings/:id/mark-to-fix - Marque une planification comme nécessitant une correction
 * 
 * Règles métier :
 * - Seules les planifications avec status = 'PLANNED' peuvent être marquées à corriger
 * - Utilisé quand il y a un problème avec le cours ou l'affectation du professeur
 * 
 * @route PATCH /api/plannings/:id/mark-to-fix
 * @access RA uniquement
 * @param {number} req.params.id - ID de la planification
 * @returns {Object} 200 - Planification marquée à corriger
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Planification introuvable
 * @returns {Object} 409 - Planification non active
 * @returns {Object} 500 - Erreur serveur
 */
planningsRouter.patch('/:id/mark-to-fix', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existing = await client.query(
      `select id, status from plannings where id = $1`,
      [id]
    );

    if (existing.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification introuvable.' });
    }

    const row = existing.rows[0] as { status: string };

    if (row.status !== 'PLANNED') {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Seule une planification active peut être marquée à corriger.' });
    }

    const result = await client.query(
      `update plannings
       set status = 'TO_FIX'
       where id = $1
         and status = 'PLANNED'
       returning id, status`,
      [id]
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification introuvable ou non active.' });
    }

    await client.query('COMMIT');
    return res.json(result.rows[0]);
  } catch (err: any) {
    await client.query('ROLLBACK');
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  } finally {
    client.release();
  }
});

/**
 * Route PATCH /api/plannings/:id/mark-fixed - Marque une planification comme corrigée (TO_FIX → PLANNED)
 * 
 * Règles métier :
 * - Seules les planifications avec status = 'TO_FIX' peuvent être marquées comme corrigées
 * - Vérifie les conflits de salle avant de repasser en PLANNED
 * 
 * @route PATCH /api/plannings/:id/mark-fixed
 * @access RA uniquement
 * @param {number} req.params.id - ID de la planification
 * @returns {Object} 200 - Planification corrigée
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Planification introuvable
 * @returns {Object} 409 - Planification non à corriger ou conflit de salle
 * @returns {Object} 500 - Erreur serveur
 */
planningsRouter.patch('/:id/mark-fixed', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existing = await client.query(
      `select id, room_id, day_date, start_time, end_time, status
       from plannings
       where id = $1`,
      [id]
    );

    if (existing.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification introuvable.' });
    }

    const row = existing.rows[0] as { room_id: number; day_date: string; start_time: string; end_time: string; status: string };

    if (row.status !== 'TO_FIX') {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Seule une planification à corriger peut être marquée comme corrigée.' });
    }

    // FOR UPDATE : verrouille la salle avant de vérifier le conflit (voir /reactivate).
    await client.query('select 1 from rooms where id = $1 for update', [row.room_id]);

    // Vérifier conflit de salle avant de repasser en PLANNED
    const hasRoomConflict = await checkRoomConflict(client, row.room_id, {
      date: row.day_date,
      startTime: row.start_time,
      endTime: row.end_time
    }, id);

    if (hasRoomConflict) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Conflit de salle : créneau déjà occupé. Impossible de marquer comme corrigée.' });
    }

    const result = await client.query(
      `update plannings
       set status = 'PLANNED'
       where id = $1
         and status = 'TO_FIX'
       returning id, status`,
      [id]
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification introuvable ou non à corriger.' });
    }

    await client.query('COMMIT');
    return res.json(result.rows[0]);
  } catch (err: any) {
    await client.query('ROLLBACK');
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  } finally {
    client.release();
  }
});

/**
 * Route DELETE /api/plannings/:id - Supprime une planification
 * 
 * Suppression en cascade : supprime d'abord les assignments liés puis la planification
 * 
 * @route DELETE /api/plannings/:id
 * @access RA uniquement
 * @param {number} req.params.id - ID de la planification
 * @returns {void} 204 - Planification supprimée
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Planification introuvable
 * @returns {Object} 500 - Erreur serveur
 */
planningsRouter.delete('/:id', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // D'abord supprimer les affectations liées
    await client.query(
      `delete from assignments where planning_id = $1`,
      [id]
    );

    // Ensuite supprimer la planification
    const result = await client.query(
      `delete from plannings
       where id = $1
       returning id`,
      [id]
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification introuvable.' });
    }

    await client.query('COMMIT');
    return res.status(204).send();
  } catch (err: any) {
    await client.query('ROLLBACK');
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  } finally {
    client.release();
  }
});

/** @} */
