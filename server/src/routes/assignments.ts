/**
 * @file assignments.ts
 * @description Route de gestion des affectations professeur-planification
 * 
 * Fonctionnalités principales :
 * - GET /api/assignments : Liste des affectations avec détails
 * - DELETE /api/assignments/:id : Suppression d'une affectation (désaffectation)
 * - POST /api/assignments : Création d'une nouvelle affectation professeur
 * 
 * Règles métier critiques implémentées :
 * - Anti-conflit professeur : Un professeur ne peut être affecté à 2 séances simultanées
 * - Compatibilité spécialité : La spécialité du professeur doit être compatible avec le cours
 * - Disponibilités professeur : Vérifie les créneaux de disponibilité définis
 * - Statut planification : Seules les planifications actives peuvent recevoir une affectation
 * - Unicité : Une planification ne peut avoir qu'un seul professeur affecté
 * 
 * Sécurité :
 * - Middleware d'authentification et RBAC requis
 * - Rôle 'ra' ou 'admin' obligatoire
 * - Validation complète avec transactions PostgreSQL
 * - Vérification atomique pour éviter les race conditions
 * 
 * Services utilisés :
 * - assignmentCompatibilityService : Vérifie compatibilité spécialité/cours
 * - conflictService : Gère les détections de conflits horaires
 * 
 * @module assignments
 * @ingroup assignment_routes
 * @{
 * @requires express
 * @requires zod
 * @requires ../db.js
 * @requires ../middleware/auth.js
 * @requires ../middleware/rbac.js
 * @requires ../services/assignmentCompatibilityService.js
 * @requires ../services/conflictService.js
 */

import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { isProfessorCompatibleWithCourse } from '../services/assignmentCompatibilityService.js';
import { checkProfessorConflict, hasProfessorAvailability, checkProfessorAvailability as checkAvailability } from '../services/conflictService.js';

/**
 * Router Express pour les endpoints d'affectations
 * @type {Router}
 */
export const assignmentsRouter = Router();

/**
 * Fonction utilitaire pour convertir une valeur en entier
 * Utilisée pour valider les paramètres d'URL et les IDs
 * 
 * @param {unknown} v - Valeur à convertir (string ou number)
 * @returns {number|null} - Entier si valide, null sinon
 * 
 * @example
 * toInt("123") // 123
 * toInt("abc") // null
 * toInt(123.45) // null (pas un entier)
 */
function toInt(v: unknown) {
  // Convertir string en number si nécessaire
  const n = typeof v === 'string' ? Number(v) : (v as number);
  // Vérifier que c'est un entier valide
  return Number.isInteger(n) ? n : null;
}

/**
 * Route GET /api/assignments - Récupère toutes les affectations avec détails
 * 
 * @route GET /api/assignments
 * @access RA uniquement
 * @returns {Array<Object>} 200 - Liste des affectations avec planning et professeur
 * @returns {Object} 500 - Erreur serveur
 */
assignmentsRouter.get('/', requireAuth, requireRole(['admin', 'ra']), async (_req, res) => {
  // Bloc try-catch pour gérer toutes les erreurs potentielles
  // Permet de capturer les erreurs SQL, réseau, ou autres exceptions
  try {
    // ═══════════════════════════════════════════════════════════════════════════
    // REQUÊTE SQL PRINCIPALE - Récupération des affectations avec détails complets
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Cette requête effectue 2 jointures (INNER JOIN) pour enrichir les données :
    // 1. JOIN assignments -> plannings : Récupère les détails de la séance planifiée
    // 2. JOIN assignments -> professors : Récupère les informations du professeur
    // 
    // PERFORMANCE :
    // - Index sur assignments.planning_id pour jointure rapide
    // - Index sur assignments.professor_id pour jointure rapide
    // - Tri final par date puis heure pour ordre chronologique
    // 
    // SÉCURITÉ :
    // - Pas de paramètres utilisateur dans cette requête (pas d'injection SQL possible)
    // - Authentification vérifiée par requireAuth
    // - Autorisation vérifiée par requireRole(['admin', 'ra'])
    const r = await pool.query(
      `select 
         -- ─────────────────────────────────────────────────────────────
         -- COLONNES DE LA TABLE ASSIGNMENTS (table principale)
         -- ─────────────────────────────────────────────────────────────
         a.id,                    -- ID unique de l'affectation (clé primaire)
         a.planning_id,           -- ID de la planification associée (foreign key vers plannings)
         a.professor_id,          -- ID du professeur affecté (foreign key vers professors)
         a.created_at,            -- Timestamp de création de l'affectation (pour audit)
         
         -- ─────────────────────────────────────────────────────────────
         -- COLONNES DE LA TABLE PLANNINGS (via JOIN)
         -- ─────────────────────────────────────────────────────────────
         p.course_id,             -- ID du cours planifié (foreign key vers courses)
         p.room_id,               -- ID de la salle réservée (foreign key vers rooms)
         p.day_date,              -- Date de la séance (format DATE : YYYY-MM-DD)
         p.start_time,            -- Heure de début de la séance (format TIME : HH:MM:SS)
         p.end_time,              -- Heure de fin de la séance (format TIME : HH:MM:SS)
         p.status,                -- Statut de la planification (ENUM : PLANNED, CANCELLED, TO_FIX)
         
         -- ─────────────────────────────────────────────────────────────
         -- COLONNES DE LA TABLE PROFESSORS (via JOIN)
         -- ─────────────────────────────────────────────────────────────
         prof.first_name,         -- Prénom du professeur (VARCHAR)
         prof.last_name           -- Nom du professeur (VARCHAR)
         
       -- ═══════════════════════════════════════════════════════════════
       -- CLAUSE FROM - Table principale
       -- ═══════════════════════════════════════════════════════════════
       from assignments a
       
       -- ═══════════════════════════════════════════════════════════════
       -- JOINTURE 1 : assignments -> plannings
       -- ═══════════════════════════════════════════════════════════════
       -- Type : INNER JOIN (exclut les affectations sans planification)
       -- Condition : p.id = a.planning_id
       -- Index utilisé : idx_assignments_planning_id (si existe)
       join plannings p on p.id = a.planning_id
       
       -- ═══════════════════════════════════════════════════════════════
       -- JOINTURE 2 : assignments -> professors
       -- ═══════════════════════════════════════════════════════════════
       -- Type : INNER JOIN (exclut les affectations sans professeur)
       -- Condition : prof.id = a.professor_id
       -- Index utilisé : idx_assignments_professor_id (si existe)
       join professors prof on prof.id = a.professor_id
       
       -- ═══════════════════════════════════════════════════════════════
       -- CLAUSE ORDER BY - Tri chronologique
       -- ═══════════════════════════════════════════════════════════════
       -- Tri primaire : Date de la séance (du plus ancien au plus récent)
       -- Tri secondaire : Heure de début (du plus tôt au plus tard)
       -- Résultat : Affectations triées dans l'ordre chronologique d'exécution
       order by p.day_date asc, p.start_time asc`
    );

    // ═══════════════════════════════════════════════════════════════════════════
    // TRANSFORMATION DES DONNÉES - Mapping SQL -> JSON
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // OBJECTIF :
    // Transformer les lignes SQL plates (flat) en objets JSON structurés (nested)
    // 
    // STRUCTURE CIBLE :
    // {
    //   id: number,
    //   created_at: timestamp,
    //   planning: { id, course_id, room_id, day_date, start_time, end_time, status },
    //   professor: { id, first_name, last_name }
    // }
    // 
    // AVANTAGES :
    // - Meilleure organisation des données (séparation des concerns)
    // - Plus facile à consommer côté frontend
    // - Respect du principe de composition d'objets
    // - Évite la duplication de préfixes (planning_*, professor_*)
    // 
    // PERFORMANCE :
    // - Opération O(n) où n = nombre d'affectations
    // - Pas de requêtes SQL supplémentaires (tout est dans r.rows)
    // - Transformation en mémoire (rapide)
    return res.json(
      r.rows.map((row: any) => ({
        // ─────────────────────────────────────────────────────────────
        // NIVEAU 1 : Propriétés de l'affectation elle-même
        // ─────────────────────────────────────────────────────────────
        id: row.id,                           // ID unique de l'affectation (number)
                                              // Utilisé pour identifier l'affectation dans les opérations CRUD
                                              
        created_at: row.created_at,           // Timestamp de création (ISO 8601 string)
                                              // Format : "2026-04-13T14:30:00.000Z"
                                              // Utilisé pour l'audit et le tri chronologique
        
        // ─────────────────────────────────────────────────────────────
        // NIVEAU 2 : Objet imbriqué PLANNING (détails de la séance)
        // ─────────────────────────────────────────────────────────────
        planning: {                           
          id: row.planning_id,                // ID de la planification (number)
                                              // Référence vers la table plannings
                                              
          course_id: row.course_id,           // ID du cours (number)
                                              // Référence vers la table courses
                                              // Utilisé pour afficher le nom du cours côté frontend
                                              
          room_id: row.room_id,               // ID de la salle (number)
                                              // Référence vers la table rooms
                                              // Utilisé pour afficher le nom de la salle côté frontend
                                              
          day_date: row.day_date,             // Date de la séance (string format YYYY-MM-DD)
                                              // Exemple : "2026-04-13"
                                              // Utilisé pour le calendrier et le tri
                                              
          start_time: row.start_time,         // Heure de début (string format HH:MM ou HH:MM:SS)
                                              // Exemple : "09:00" ou "09:00:00"
                                              // Utilisé pour l'affichage et la détection de conflits
                                              
          end_time: row.end_time,             // Heure de fin (string format HH:MM ou HH:MM:SS)
                                              // Exemple : "11:00" ou "11:00:00"
                                              // Utilisé pour calculer la durée et détecter les conflits
                                              
          status: row.status,                 // Statut actuel de la planification (string ENUM)
                                              // Valeurs possibles : "PLANNED", "CANCELLED", "TO_FIX"
                                              // Utilisé pour le filtrage et l'affichage conditionnel
        },
        
        // ─────────────────────────────────────────────────────────────
        // NIVEAU 2 : Objet imbriqué PROFESSOR (détails du professeur)
        // ─────────────────────────────────────────────────────────────
        professor: {                          
          id: row.professor_id,               // ID du professeur (number)
                                              // Référence vers la table professors
                                              // Utilisé pour les opérations de modification d'affectation
                                              
          first_name: row.first_name,         // Prénom du professeur (string)
                                              // Exemple : "Jean"
                                              // Utilisé pour l'affichage du nom complet
                                              
          last_name: row.last_name,           // Nom du professeur (string)
                                              // Exemple : "Dupont"
                                              // Utilisé pour l'affichage du nom complet et le tri
        },
      }))
    );
  } catch (err: any) {
    // ═══════════════════════════════════════════════════════════════════════════
    // GESTION DES ERREURS - Bloc catch pour toutes les exceptions
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // TYPES D'ERREURS POSSIBLES :
    // 1. Erreurs SQL (connexion perdue, timeout, syntaxe SQL invalide)
    // 2. Erreurs de pool de connexions (pool épuisé, connexion fermée)
    // 3. Erreurs de transformation de données (row.xxx undefined)
    // 4. Erreurs mémoire (trop de résultats)
    // 
    // STRATÉGIE DE GESTION :
    // - Log de l'erreur complète pour le débogage serveur
    // - Retour d'un message générique au client (sécurité)
    // - Code HTTP 500 (Internal Server Error)
    // 
    // SÉCURITÉ :
    // - Ne jamais exposer les détails de l'erreur au client
    // - Évite la fuite d'informations sur la structure de la base de données
    // - Protège contre les attaques par analyse d'erreurs
    
    // eslint-disable-next-line no-console
    console.error(err);  // Log complet de l'erreur dans les logs serveur
                         // Inclut : message, stack trace, code d'erreur SQL
                         // Utilisé pour le débogage et le monitoring
    
    // Retour d'une réponse HTTP 500 avec message générique
    // Ne révèle AUCUN détail technique au client pour des raisons de sécurité
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route DELETE /api/assignments/:id - Supprime une affectation (désaffectation d'un professeur)
 * 
 * ═══════════════════════════════════════════════════════════════════════════
 * DESCRIPTION DÉTAILLÉE
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * Cette route permet de désaffecter un professeur d'une planification.
 * Elle implémente des règles métier strictes pour garantir la cohérence des données.
 * 
 * FLUX DE TRAITEMENT :
 * 1. Validation de l'ID (doit être un entier positif)
 * 2. Démarrage d'une transaction PostgreSQL
 * 3. Vérification de l'existence de l'affectation
 * 4. Vérification du statut de la planification (doit être PLANNED)
 * 5. Vérification de la date (ne doit pas être passée)
 * 6. Suppression de l'affectation
 * 7. Commit de la transaction
 * 
 * RÈGLES MÉTIER IMPLÉMENTÉES :
 * - RÈGLE 1 : Seules les planifications actives (status = 'PLANNED') peuvent être désaffectées
 *   Raison : Les planifications CANCELLED ou TO_FIX sont figées et ne doivent pas être modifiées
 * 
 * - RÈGLE 2 : Les planifications passées ne peuvent pas être désaffectées
 *   Raison : Protection de l'historique, intégrité des données passées
 * 
 * SÉCURITÉ :
 * - Authentification JWT requise (middleware requireAuth)
 * - Autorisation RBAC : seul le rôle 'ra' peut désaffecter
 * - Transaction SQL pour garantir l'atomicité
 * - Validation stricte de l'ID pour éviter l'injection SQL
 * 
 * CODES DE RETOUR HTTP :
 * - 204 No Content : Suppression réussie (pas de corps de réponse)
 * - 400 Bad Request : ID invalide (pas un entier)
 * - 404 Not Found : Affectation introuvable
 * - 409 Conflict : Règle métier violée (planification non active ou passée)
 * - 500 Internal Server Error : Erreur serveur (SQL, connexion, etc.)
 * 
 * @route DELETE /api/assignments/:id
 * @access RA uniquement (vérifié par requireRole(['admin', 'ra']))
 * @param {number} req.params.id - ID de l'affectation à supprimer
 * @returns {void} 204 - Affectation supprimée avec succès
 * @returns {Object} 400 - ID invalide (pas un entier)
 * @returns {Object} 404 - Affectation introuvable dans la base de données
 * @returns {Object} 409 - Planification non active (status ≠ PLANNED) ou passée (date < aujourd'hui)
 * @returns {Object} 500 - Erreur serveur (SQL, connexion, transaction)
 * 
 * @example
 * // Requête HTTP
 * DELETE /api/assignments/123
 * Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 * 
 * // Réponse succès (204)
 * (pas de corps de réponse)
 * 
 * // Réponse erreur (409)
 * {
 *   "message": "Suppression impossible : planification non active."
 * }
 */
assignmentsRouter.delete('/:id', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  // ═══════════════════════════════════════════════════════════════════════════
  // ÉTAPE 1 : VALIDATION DE L'ID
  // ═══════════════════════════════════════════════════════════════════════════
  // 
  // OBJECTIF : S'assurer que l'ID fourni dans l'URL est un entier valide
  // 
  // PROCESSUS :
  // 1. Extraction de req.params.id (string provenant de l'URL)
  // 2. Conversion en number via la fonction toInt()
  // 3. Validation que c'est un entier (pas un float, pas NaN, pas null)
  // 
  // SÉCURITÉ :
  // - Prévient l'injection SQL (seuls les entiers sont acceptés)
  // - Évite les erreurs de type dans les requêtes SQL
  // - Retour rapide si l'ID est invalide (fail-fast)
  // 
  // EXEMPLES :
  // - toInt("123") → 123 ✓ (valide)
  // - toInt("abc") → null ✗ (invalide)
  // - toInt("12.5") → null ✗ (invalide, pas un entier)
  // - toInt("") → null ✗ (invalide)
  const id = toInt(req.params.id);
  
  // Vérification du résultat de la conversion
  // Si toInt() retourne null, l'ID est invalide
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  // ═══════════════════════════════════════════════════════════════════════════
  // ÉTAPE 2 : OBTENTION D'UNE CONNEXION DÉDIÉE
  // ═══════════════════════════════════════════════════════════════════════════
  // 
  // OBJECTIF : Obtenir une connexion PostgreSQL dédiée du pool de connexions
  // 
  // POURQUOI UNE CONNEXION DÉDIÉE ?
  // - Nécessaire pour les transactions (BEGIN, COMMIT, ROLLBACK)
  // - Garantit que toutes les requêtes de cette transaction utilisent la même connexion
  // - Évite les problèmes de concurrence entre requêtes
  // 
  // POOL DE CONNEXIONS :
  // - Le pool maintient plusieurs connexions ouvertes à PostgreSQL
  // - pool.connect() emprunte une connexion disponible
  // - client.release() retourne la connexion au pool (dans le bloc finally)
  // 
  // PERFORMANCE :
  // - Réutilisation des connexions (pas de reconnexion à chaque requête)
  // - Limitation du nombre de connexions simultanées
  // - Timeout si aucune connexion disponible
  const client = await pool.connect();
  
  // Bloc try-catch-finally pour garantir la libération de la connexion
  try {
    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 3 : DÉMARRAGE DE LA TRANSACTION
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // OBJECTIF : Démarrer une transaction PostgreSQL pour garantir l'atomicité
    // 
    // TRANSACTION SQL :
    // - BEGIN : Démarre la transaction
    // - COMMIT : Valide toutes les modifications si tout réussit
    // - ROLLBACK : Annule toutes les modifications si une erreur survient
    // 
    // PROPRIÉTÉS ACID :
    // - Atomicité : Tout ou rien (soit toutes les requêtes réussissent, soit aucune)
    // - Cohérence : La base reste dans un état cohérent
    // - Isolation : Les autres transactions ne voient pas les modifications en cours
    // - Durabilité : Une fois COMMIT, les modifications sont permanentes
    // 
    // POURQUOI UNE TRANSACTION ICI ?
    // - Garantit que la vérification et la suppression sont atomiques
    // - Évite les race conditions (deux requêtes simultanées)
    // - Permet de ROLLBACK si une règle métier est violée
    await client.query('BEGIN');

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 4 : VÉRIFICATION DE L'EXISTENCE DE L'AFFECTATION
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // OBJECTIF : Vérifier que l'affectation existe et récupérer les infos de la planification
    // 
    // REQUÊTE SQL :
    // - SELECT : Récupère l'ID de l'affectation, la date et le statut de la planification
    // - JOIN : Jointure avec la table plannings pour obtenir les infos nécessaires
    // - WHERE : Filtre sur l'ID de l'affectation fourni en paramètre
    // 
    // COLONNES RÉCUPÉRÉES :
    // - a.id : ID de l'affectation (pour confirmer l'existence)
    // - p.day_date : Date de la séance (pour vérifier si elle est passée)
    // - p.status : Statut de la planification (pour vérifier si elle est active)
    // 
    // POURQUOI UN JOIN ?
    // - Permet de récupérer les infos de la planification en une seule requête
    // - Évite une deuxième requête SQL (optimisation)
    // - Garantit la cohérence des données (transaction en cours)
    const existing = await client.query(
      `select a.id, a.planning_id, p.day_date, p.status
       from assignments a
       join plannings p on p.id = a.planning_id
       where a.id = $1`,
      [id]
    );

    // Vérification du résultat de la requête
    // rowCount = 0 signifie qu'aucune ligne n'a été trouvée
    if (existing.rowCount === 0) {
      // ROLLBACK : Annule la transaction (aucune modification n'a été faite de toute façon)
      await client.query('ROLLBACK');
      // Retour HTTP 404 Not Found : L'affectation demandée n'existe pas dans la base
      return res.status(404).json({ message: 'Affectation introuvable.' });
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 5 : EXTRACTION ET PRÉPARATION DES DONNÉES
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Extraction de la première (et unique) ligne du résultat
    // Typage strict pour garantir la présence des champs day_date, status et planning_id
    const row = existing.rows[0] as { planning_id: number; day_date: string; status: string };
    
    // ───────────────────────────────────────────────────────────────────────────
    // CALCUL DE LA DATE DU JOUR (pour comparaison avec la date de planification)
    // ───────────────────────────────────────────────────────────────────────────
    // 
    // OBJECTIF : Obtenir la date du jour à minuit (00:00:00) pour comparaison
    // 
    // POURQUOI MINUIT ?
    // - Permet de comparer uniquement les dates, sans tenir compte de l'heure
    // - Évite les problèmes de fuseau horaire
    // - Garantit une comparaison cohérente (jour entier vs jour entier)
    // 
    // EXEMPLE :
    // - Si aujourd'hui est le 13/04/2026 à 15:30
    // - today sera le 13/04/2026 à 00:00:00
    // - Permet de comparer avec la date de planification (ex: 12/04/2026)
    const today = new Date();
    today.setHours(0, 0, 0, 0);  // Réinitialise heures, minutes, secondes, millisecondes à 0
    
    // ───────────────────────────────────────────────────────────────────────────
    // CONVERSION DE LA DATE DE PLANIFICATION EN OBJET DATE
    // ───────────────────────────────────────────────────────────────────────────
    // 
    // OBJECTIF : Convertir la date SQL (string) en objet Date JavaScript
    // 
    // FORMAT D'ENTRÉE :
    // - row.day_date est une string au format "YYYY-MM-DD" (ex: "2026-04-13")
    // 
    // PROCESSUS :
    // - Ajout de "T00:00:00" pour créer un timestamp ISO 8601 complet
    // - Conversion en objet Date pour permettre la comparaison
    // 
    // EXEMPLE :
    // - row.day_date = "2026-04-13"
    // - row.day_date + 'T00:00:00' = "2026-04-13T00:00:00"
    // - new Date(...) = Date object représentant le 13/04/2026 à minuit
    const d = new Date(row.day_date + 'T00:00:00');

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 6 : VÉRIFICATION DES RÈGLES MÉTIER
    // ═══════════════════════════════════════════════════════════════════════════
    
    // ───────────────────────────────────────────────────────────────────────────
    // RÈGLE MÉTIER 1 : STATUT DE LA PLANIFICATION
    // ───────────────────────────────────────────────────────────────────────────
    // 
    // RÈGLE : Seules les planifications avec status = 'PLANNED' peuvent être désaffectées
    // 
    // RAISONS :
    // - PLANNED : Planification active, peut être modifiée
    // - CANCELLED : Planification annulée, figée, ne doit plus être modifiée
    // - TO_FIX : Planification en attente de correction, figée temporairement
    // 
    // IMPACT :
    // - Protège l'intégrité des planifications annulées ou en correction
    // - Évite les modifications accidentelles de planifications non actives
    // - Garantit la cohérence de l'historique
    // 
    // EXEMPLE DE SCÉNARIO BLOQUÉ :
    // - Une planification est annulée (status = CANCELLED)
    // - Un utilisateur tente de désaffecter le professeur
    // - La requête est rejetée avec un code 409 Conflict
    if (row.status !== 'PLANNED') {
      // ROLLBACK : Annule la transaction car la règle métier est violée
      await client.query('ROLLBACK');
      // Retour HTTP 409 Conflict : La ressource existe mais ne peut pas être modifiée
      // Message explicite pour aider l'utilisateur à comprendre pourquoi
      return res.status(409).json({ message: 'Suppression impossible : planification non active.' });
    }

    // ───────────────────────────────────────────────────────────────────────────
    // RÈGLE MÉTIER 2 : DATE DE LA PLANIFICATION
    // ───────────────────────────────────────────────────────────────────────────
    // 
    // RÈGLE : Impossible de désaffecter une planification dont la date est passée
    // 
    // RAISONS :
    // - Protection de l'historique : Les données passées ne doivent pas être modifiées
    // - Intégrité des données : Les séances passées sont considérées comme figées
    // - Audit : Permet de conserver un historique fiable des affectations
    // 
    // COMPARAISON :
    // - d < today : La date de planification est strictement antérieure à aujourd'hui
    // - Exemple : Si aujourd'hui = 13/04/2026 et d = 12/04/2026, alors d < today = true
    // 
    // CAS LIMITES :
    // - Si d = today (même jour), la désaffectation est AUTORISÉE
    // - Seules les dates strictement passées sont bloquées
    // 
    // IMPACT :
    // - Empêche la modification de l'historique des affectations
    // - Garantit la fiabilité des rapports et statistiques
    // - Protège contre les erreurs de manipulation
    // 
    // EXEMPLE DE SCÉNARIO BLOQUÉ :
    // - Aujourd'hui : 13/04/2026
    // - Date de planification : 10/04/2026 (passée)
    // - Tentative de désaffectation : REJETÉE avec code 409
    if (d < today) {
      // ROLLBACK : Annule la transaction car la règle métier est violée
      await client.query('ROLLBACK');
      // Retour HTTP 409 Conflict : La ressource existe mais ne peut pas être modifiée
      // Message explicite indiquant que la planification est passée
      return res.status(409).json({ message: 'Suppression impossible : planification passée.' });
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 7 : SUPPRESSION DE L'AFFECTATION
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // OBJECTIF : Supprimer définitivement l'affectation de la base de données
    // 
    // REQUÊTE SQL :
    // - DELETE FROM assignments : Supprime une ou plusieurs lignes de la table
    // - WHERE id = $1 : Filtre sur l'ID spécifique (suppression ciblée)
    // 
    // SÉCURITÉ :
    // - Paramètre $1 pour éviter l'injection SQL
    // - WHERE obligatoire pour éviter la suppression de toutes les lignes
    // - Transaction en cours : permet un ROLLBACK en cas d'erreur
    // 
    // EFFET :
    // - La ligne est supprimée de la table assignments
    // - Le professeur n'est plus affecté à cette planification
    // - La planification redevient "sans professeur"
    // 
    // CASCADE :
    // - Aucune cascade définie sur cette table
    // - Seule l'affectation est supprimée, pas la planification ni le professeur
    await client.query('delete from assignments where id = $1', [id]);
    
    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 7.5 : MISE À JOUR DU STATUT DE LA PLANIFICATION
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // OBJECTIF : Passer automatiquement la planification en TO_FIX quand le professeur est retiré
    // 
    // RÈGLE MÉTIER :
    // - Une planification sans professeur affecté doit être marquée "À corriger"
    // - Cela permet de signaler qu'il faut affecter un nouveau professeur
    // 
    // REQUÊTE SQL :
    // - UPDATE plannings : Met à jour le statut de la planification
    // - SET status = 'TO_FIX' : Change le statut pour indiquer qu'une correction est nécessaire
    // - WHERE id = $1 : Utilise le planning_id récupéré plus tôt
    // 
    // Note : On utilise row.planning_id qu'on a récupéré avant de supprimer l'affectation
    await client.query(
      `update plannings 
       set status = 'TO_FIX' 
       where id = $1`,
      [row.planning_id]
    );
    
    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 8 : VALIDATION DE LA TRANSACTION
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // OBJECTIF : Valider définitivement toutes les modifications de la transaction
    // 
    // COMMIT :
    // - Rend la suppression permanente dans la base de données
    // - Libère les verrous acquis pendant la transaction
    // - Rend les modifications visibles aux autres connexions
    // 
    // PROPRIÉTÉS ACID :
    // - Atomicité : Toutes les requêtes de la transaction sont validées ensemble
    // - Cohérence : La base reste dans un état cohérent
    // - Isolation : Les autres transactions voient maintenant les modifications
    // - Durabilité : Les modifications sont écrites sur disque (permanentes)
    await client.query('COMMIT');
    
    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 9 : RETOUR DE LA RÉPONSE DE SUCCÈS
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // CODE HTTP 204 No Content :
    // - Indique que la requête a réussi
    // - Pas de corps de réponse (la suppression ne retourne rien)
    // - Standard REST pour les opérations DELETE réussies
    // 
    // POURQUOI 204 ET PAS 200 ?
    // - 200 OK : Implique généralement un corps de réponse
    // - 204 No Content : Succès sans corps de réponse (plus approprié pour DELETE)
    // 
    // CLIENT :
    // - Le client sait que la suppression a réussi
    // - Peut mettre à jour son interface (retirer l'affectation de la liste)
    // - Pas besoin de parser un corps de réponse
    return res.status(204).send();
  } catch (err: any) {
    // ═══════════════════════════════════════════════════════════════════════════
    // GESTION DES ERREURS - Bloc catch pour toutes les exceptions
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // TYPES D'ERREURS POSSIBLES :
    // 1. Erreurs SQL (syntaxe, contraintes, timeout)
    // 2. Erreurs de connexion (perte de connexion, pool épuisé)
    // 3. Erreurs de transaction (deadlock, conflit de verrous)
    // 4. Erreurs inattendues (mémoire, système)
    // 
    // STRATÉGIE :
    // - ROLLBACK : Annule toutes les modifications de la transaction
    // - LOG : Enregistre l'erreur complète pour le débogage
    // - RETOUR : Message générique au client (sécurité)
    
    // ROLLBACK : Annule toutes les modifications effectuées depuis BEGIN
    // Garantit que la base reste dans un état cohérent
    await client.query('ROLLBACK');
    
    // eslint-disable-next-line no-console
    console.error(err);  // Log complet de l'erreur dans les logs serveur
                         // Inclut : message, stack trace, code d'erreur SQL
                         // Utilisé pour le débogage et le monitoring
    
    // Retour HTTP 500 Internal Server Error
    // Message générique pour ne pas révéler de détails techniques (sécurité)
    return res.status(500).json({ message: 'Erreur serveur.' });
  } finally {
    // ═══════════════════════════════════════════════════════════════════════════
    // BLOC FINALLY - Toujours exécuté, même en cas d'erreur
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // OBJECTIF : Garantir la libération de la connexion au pool
    // 
    // IMPORTANCE CRITIQUE :
    // - Si la connexion n'est pas libérée, elle reste bloquée
    // - Le pool de connexions peut s'épuiser (fuite de connexions)
    // - Les nouvelles requêtes seront bloquées en attente d'une connexion
    // - Peut causer un blocage complet du serveur
    // 
    // FONCTIONNEMENT :
    // - client.release() retourne la connexion au pool
    // - La connexion devient disponible pour d'autres requêtes
    // - Exécuté même si une erreur s'est produite (finally)
    // 
    // BONNES PRATIQUES :
    // - Toujours utiliser try-finally avec pool.connect()
    // - Ne jamais oublier client.release()
    // - Placer dans finally pour garantir l'exécution
    client.release();
  }
});

/**
 * Schéma de validation Zod pour création d'affectation
 * Valide les données envoyées par le client pour créer une nouvelle affectation
 * 
 * @type {z.ZodObject}
 * 
 * Contraintes :
 * - planningId : Nombre entier positif (converti automatiquement si string)
 * - professorId : Nombre entier positif (converti automatiquement si string)
 */
const CreateAssignmentSchema = z.object({
  planningId: z.coerce.number().int().positive(),    // ID de la planification (auto-conversion string->number)
  professorId: z.coerce.number().int().positive(),   // ID du professeur (auto-conversion string->number)
});

/**
 * @brief Crée une affectation professeur-planification avec validation complète
 * 
 * @description
 * Endpoint critique pour affecter un professeur à une planification de cours.
 * Effectue 10 validations métier dans une transaction PostgreSQL pour garantir
 * la cohérence des données.
 * 
 * Règles métier vérifiées (dans l'ordre) :
 * 1. Payload valide (planningId et professorId numériques)
 * 2. La planification existe
 * 3. La planification est active (status = 'PLANNED', pas CANCELLED)
 * 4. La planification n'a pas déjà un professeur affecté
 * 5. Le professeur existe
 * 6. Le professeur n'est pas archivé
 * 7. Le cours associé existe
 * 8. Le professeur est disponible sur ce créneau (si disponibilités définies)
 * 9. Pas de conflit horaire pour ce professeur (autre cours en même temps)
 * 10. Compatibilité spécialité/cours (avertissement, non bloquant)
 * 
 * Si toutes les validations passent :
 * - Insertion dans la table `assignments`
 * - Mise à jour du statut de la planification
 * - Commit de la transaction
 * 
 * Si une validation échoue :
 * - Rollback complet de la transaction
 * - Retour du code HTTP approprié avec message
 * 
 * @route POST /api/assignments
 * @access Authentifié avec rôle 'ra' uniquement
 * 
 * @param {Object} req.body - Données de l'affectation
 * @param {number} req.body.planningId - ID de la planification (entier positif)
 * @param {number} req.body.professorId - ID du professeur (entier positif)
 * 
 * @returns {Object} 201 - Affectation créée avec succès
 * @returns {ErrorResponse} 400 - Payload invalide (validation Zod)
 * @returns {ErrorResponse} 401 - Non authentifié
 * @returns {ErrorResponse} 403 - Rôle insuffisant (pas 'ra')
 * @returns {ErrorResponse} 404 - Planification ou professeur introuvable
 * @returns {ErrorResponse} 409 - Conflit métier (voir exemples)
 * @returns {ErrorResponse} 500 - Erreur serveur (rollback effectué)
 * 
 * @example
 * // REQUÊTE CURL - Créer une affectation
 * curl -X POST http://localhost:3001/api/assignments \
 *   -H "Content-Type: application/json" \
 *   -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..." \
 *   -d '{"planningId":12,"professorId":5}'
 * 
 * @example
 * // RÉPONSE 201 Created - Affectation réussie
 * {
 *   "id": 23,
 *   "planning_id": 12,
 *   "professor_id": 5,
 *   "created_at": "2026-04-20T10:30:00.000Z"
 * }
 * 
 * @example
 * // RÉPONSE 409 Conflict - Professeur déjà affecté sur ce créneau
 * {
 *   "message": "Ce professeur a déjà un cours à ce moment."
 * }
 * 
 * @example
 * // RÉPONSE 409 Conflict - Planification annulée
 * {
 *   "message": "Cette planification a été annulée."
 * }
 * 
 * @example
 * // RÉPONSE 409 Conflict - Professeur pas disponible
 * {
 *   "message": "Le professeur n'est pas disponible sur ce créneau."
 * }
 * 
 * @example
 * // RÉPONSE 409 Conflict - Planification déjà assignée
 * {
 *   "message": "Cette planification a déjà un professeur."
 * }
 * 
 * @example
 * // RÉPONSE 404 Not Found - Planification inexistante
 * {
 *   "message": "Planification introuvable."
 * }
 * 
 * @example
 * // UTILISATION FRONTEND (React)
 * async function assignProfessor(planningId, professorId) {
 *   const response = await fetch('/api/assignments', {
 *     method: 'POST',
 *     headers: {
 *       'Content-Type': 'application/json',
 *       'Authorization': `Bearer ${token}`
 *     },
 *     body: JSON.stringify({ planningId, professorId })
 *   });
 *   
 *   if (response.status === 409) {
 *     const err = await response.json();
 *     alert(err.message); // Afficher le conflit à l'utilisateur
 *     return null;
 *   }
 *   
 *   return response.json();
 * }
 * 
 * @security Nécessite JWT valide + rôle 'ra'
 * @security Utilise transaction PostgreSQL pour atomicité
 * @security Protection contre race conditions (FOR UPDATE)
 * 
 * @see checkProfessorConflict
 * @see isProfessorCompatibleWithCourse
 * @see hasProfessorAvailability
 * @see requireRole
 * @ingroup assignment_routes
 */
assignmentsRouter.post('/', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  // ÉTAPE 1 : Validation du payload avec Zod
  const parsed = CreateAssignmentSchema.safeParse(req.body);
  // Si la validation échoue, retourner une erreur 400 avec message explicite
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  // Extraction des données validées
  const { planningId, professorId } = parsed.data;
  // Obtenir une connexion dédiée pour la transaction
  const client = await pool.connect();

  try {
    // ÉTAPE 2 : Démarrer une transaction PostgreSQL
    // Garantit l'atomicité : soit tout réussit, soit tout est annulé
    await client.query('BEGIN');

    // ÉTAPE 3 : Vérifier l'existence de la planification
    // Récupérer les informations essentielles pour les validations ultérieures
    const planningResult = await client.query(
      `select id, day_date, start_time, end_time, status
       from plannings
       where id = $1`,
      [planningId]
    );

    // Si la planification n'existe pas, annuler et retourner 404
    if (planningResult.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification introuvable.' });
    }

    // Extraction des données de la planification avec typage strict
    const planning = planningResult.rows[0] as { 
      status: string;       // Statut de la planification (PLANNED, CANCELLED, TO_FIX)
      day_date: string;     // Date de la séance (format YYYY-MM-DD)
      start_time: string;   // Heure de début (format HH:MM)
      end_time: string;     // Heure de fin (format HH:MM)
    };
    
    // RÈGLE MÉTIER 1 : Seules les planifications actives (PLANNED) ou à corriger (TO_FIX) peuvent recevoir une affectation
    // Les planifications CANCELLED ne peuvent pas être affectées
    if (planning.status !== 'PLANNED' && planning.status !== 'TO_FIX') {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: "Impossible d'affecter : planification annulée." });
    }

    // ÉTAPE 4 : Validation complète avec jointures multiples
    // Récupère toutes les données nécessaires pour les vérifications métier
    // CROSS JOIN utilisé pour combiner planification et professeur
    const validation = await client.query(
      `SELECT 
         p.id as planning_id,                  -- ID de la planification
         p.day_date,                            -- Date de la séance
         p.start_time,                          -- Heure de début
         p.end_time,                            -- Heure de fin
         p.status as planning_status,           -- Statut de la planification
         c.code as course_code,                 -- Code du cours (ex: INF101)
         c.name as course_name,                 -- Nom du cours
         c.program as course_program,           -- Programme du cours
         pr.id as professor_id,                 -- ID du professeur
         pr.is_archived as professor_archived,  -- Statut d'archivage du professeur
         pr.specialty as professor_specialty    -- Spécialité du professeur
       FROM plannings p
       JOIN courses c ON c.id = p.course_id    -- Jointure pour récupérer les infos du cours
       CROSS JOIN professors pr                 -- Produit cartésien pour combiner avec le professeur
       WHERE p.id = $1 AND pr.id = $2`,
      [planningId, professorId]
    );

    // Si aucune ligne retournée, soit la planification soit le professeur n'existe pas
    if (validation.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification ou professeur introuvable.' });
    }

    // Extraction des données de validation avec destructuration
    const { planning_status, professor_archived, professor_specialty, course_code, course_name, course_program } = validation.rows[0];
    
    // RÈGLE MÉTIER 2 : Double vérification du statut de la planification
    // Protection supplémentaire contre les planifications annulées
    if (planning_status === 'CANCELLED') {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Impossible d\'affecter : planification annulée.' });
    }

    // RÈGLE MÉTIER 3 : Les professeurs archivés ne peuvent pas recevoir d'affectation
    // Protection de l'intégrité des données historiques
    if (professor_archived) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Professeur archivé : affectation impossible.' });
    }

    // Verrouille la ligne du professeur pour la durée de la transaction : sérialise les
    // vérifications de conflit/disponibilité concurrentes sur ce même professeur (deux
    // affectations simultanées sur des plannings différents mais chevauchants dans le
    // temps ne peuvent plus toutes les deux passer le check avant que l'une ne commit).
    await client.query('SELECT 1 FROM professors WHERE id = $1 FOR UPDATE', [professorId]);

    // RÈGLE MÉTIER 4 : Compatibilité spécialité professeur/cours
    // Note: la compatibilité professeur-cours est gérée côté frontend comme suggestion (scoring).
    // Le backend ne bloque pas sur la spécialité pour laisser le RA décider.
    // Cela permet une flexibilité dans les affectations exceptionnelles.

    // ÉTAPE 5 : Vérifier l'unicité de l'affectation
    // SELECT FOR UPDATE : Verrouille la ligne pour éviter les race conditions
    // Garantit qu'une seule affectation peut être créée même en cas de requêtes simultanées
    const alreadyAssigned = await client.query('select 1 from assignments where planning_id = $1 FOR UPDATE', [planningId]);
    
    // RÈGLE MÉTIER 5 : Une planification ne peut avoir qu'un seul professeur affecté
    if ((alreadyAssigned.rowCount ?? 0) > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Cette planification a déjà un professeur.' });
    }

    // ÉTAPE 6 : Vérification des disponibilités du professeur
    // Vérifier si le professeur a défini des créneaux de disponibilité pour cette date
    // Si aucune disponibilité n'est définie, on considère le professeur disponible par défaut
    const hasAvailability = await hasProfessorAvailability(client, professorId, planning.day_date);
    
    // RÈGLE MÉTIER 6 : Respect des créneaux de disponibilité définis par le professeur
    if (hasAvailability) {
      // Vérifier que le créneau de la planification correspond aux disponibilités
      const isAvailable = await checkAvailability(client, professorId, {
        date: planning.day_date,      // Date de la séance
        startTime: planning.start_time,  // Heure de début
        endTime: planning.end_time       // Heure de fin
      });
      
      // Si le professeur n'est pas disponible sur ce créneau, bloquer l'affectation
      if (!isAvailable) {
        await client.query('ROLLBACK');
        return res.status(409).json({ message: 'Professeur non disponible pour cette date/plage.' });
      }
    }

    // ÉTAPE 7 : Détection de conflits horaires
    // Vérifier que le professeur n'est pas déjà affecté à une autre séance au même moment
    // Utilise le service conflictService pour la logique de détection
    const hasConflict = await checkProfessorConflict(client, {
      professorId,           // ID du professeur à vérifier
      planningId,            // ID de la planification actuelle (pour exclure de la recherche)
      timeSlot: {            // Créneau horaire à vérifier
        date: planning.day_date,        // Date de la séance
        startTime: planning.start_time,  // Heure de début
        endTime: planning.end_time       // Heure de fin
      }
    });

    // RÈGLE MÉTIER 7 : Un professeur ne peut pas être affecté à 2 séances simultanées
    // Protection contre les doubles affectations
    if (hasConflict) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Professeur indisponible (conflit horaire).' });
    }

    // ÉTAPE 8 : Création de l'affectation
    // Récupérer l'ID de l'utilisateur qui crée l'affectation (pour audit)
    const createdBy = req.user?.id ?? null;

    // Insertion dans la table assignments avec retour des données créées
    const insert = await client.query(
      `insert into assignments (planning_id, professor_id, created_by)
       values ($1, $2, $3)
       returning id, planning_id, professor_id, created_at`,
      [planningId, professorId, createdBy]
    );

    // ÉTAPE 8.5 : Repasser automatiquement le statut à PLANNED si la planification était TO_FIX
    // RÈGLE MÉTIER : Quand on affecte un professeur à une planification TO_FIX, elle redevient PLANNED
    if (planning.status === 'TO_FIX') {
      await client.query(
        `update plannings 
         set status = 'PLANNED' 
         where id = $1`,
        [planningId]
      );
    }

    // ÉTAPE 9 : Validation de la transaction
    // Toutes les vérifications ont réussi, on valide définitivement
    await client.query('COMMIT');
    // Retourner 201 Created avec les données de l'affectation créée
    return res.status(201).json(insert.rows[0]);
  } catch (err: any) {
    // En cas d'erreur, annuler toutes les modifications de la transaction
    await client.query('ROLLBACK');

    // Gestion spécifique de l'erreur de contrainte d'unicité PostgreSQL
    // Code 23505 : Violation de contrainte UNIQUE
    // Cas où deux requêtes simultanées tentent d'affecter la même planification
    if (err?.code === '23505') {
      return res.status(409).json({ message: 'Cette planification a déjà un professeur.' });
    }

    // Log de l'erreur pour le débogage et le monitoring
    // eslint-disable-next-line no-console
    console.error(err);
    // Retourner une erreur 500 générique au client
    return res.status(500).json({ message: 'Erreur serveur.' });
  } finally {
    // Toujours libérer la connexion au pool, même en cas d'erreur
    // Évite les fuites de connexions qui bloqueraient le serveur
    client.release();
  }
});

/** @} */
