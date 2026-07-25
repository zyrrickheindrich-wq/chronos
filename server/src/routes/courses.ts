/**
 * @file courses.ts
 * @description Routes de gestion des cours - CRUD complet avec archivage et validation métier
 * 
 * Ce module gère toutes les opérations liées aux cours du système.
 * Les cours sont utilisés dans les planifications et doivent respecter des contraintes métier strictes.
 * 
 * Fonctionnalités :
 * - Liste des cours (incluant archivés)
 * - Création de cours avec validation du code unique
 * - Modification avec vérification de compatibilité des planifications
 * - Archivage avec vérification d'utilisation
 * - Désarchivage
 * 
 * Sécurité :
 * - Toutes les routes nécessitent authentification JWT (requireAuth)
 * - Toutes les routes nécessitent le rôle 'ra' (requireRole)
 * - Validation stricte avec Zod
 * 
 * Règles métier :
 * - Code de cours unique (contrainte DB)
 * - Type de salle requis : 'classe' ou 'labo'
 * - Impossible d'archiver un cours utilisé dans une planification active
 * - Impossible de changer le type de salle si des planifications actives utilisent l'ancien type
 * 
 * Archivage :
 * - Soft delete : is_archived = true
 * - Traçabilité : archived_at (timestamp), archived_by (user_id)
 * - Vérification d'utilisation avant archivage
 * 
 * Endpoints :
 * - GET /api/courses : Liste tous les cours
 * - POST /api/courses : Crée un nouveau cours
 * - PUT /api/courses/:id : Modifie un cours
 * - PATCH /api/courses/:id/archive : Archive un cours
 * - PATCH /api/courses/:id/unarchive : Désarchive un cours
 * 
 * @module routes/courses
 * @defgroup course_routes Routes de cours
 * @ingroup course_routes
 * @{
 * @requires express
 * @requires zod
 * @requires ../db
 * @requires ../middleware/auth
 * @requires ../middleware/rbac
 */

import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

/**
 * Router Express pour les routes cours
 * Toutes les routes nécessitent authentification et rôle ra
 * @type {express.Router}
 */
export const coursesRouter = Router();

/**
 * Convertit une valeur inconnue en entier
 * 
 * Utilisée pour valider les paramètres d'URL (ex: /courses/:id)
 * Retourne null si la conversion échoue pour faciliter la validation
 * 
 * @param {unknown} v - Valeur à convertir (généralement req.params.id)
 * @returns {number|null} Entier valide ou null si conversion impossible
 * 
 * @example
 * toInt("123") // retourne 123
 * toInt("abc") // retourne null
 * toInt(123) // retourne 123
 */
function toInt(v: unknown) {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return Number.isInteger(n) ? n : null;
}

/**
 * Route GET /api/courses - Récupère la liste de tous les cours
 * 
 * Retourne tous les cours du système, incluant les cours archivés.
 * Les cours sont triés par code alphabétique croissant.
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'ra' (requireRole)
 * 
 * Champs retournés :
 * - id : Identifiant unique
 * - name : Nom du cours
 * - code : Code unique du cours (ex: "INF1234")
 * - duration_minutes : Durée en minutes
 * - program : Programme d'études (optionnel)
 * - study_level : Niveau d'études (optionnel)
 * - required_room_type : Type de salle requis ('classe' ou 'labo')
 * - is_archived : Statut d'archivage (boolean)
 * - archived_at : Date d'archivage (null si non archivé)
 * - archived_by : ID de l'utilisateur qui a archivé (null si non archivé)
 * 
 * @route GET /api/courses
 * @access RA uniquement
 * @returns {Array<Object>} 200 - Liste des cours
 * @returns {Object} 500 - Erreur serveur
 */
coursesRouter.get('/', requireAuth, requireRole(['admin', 'ra']), async (_req, res) => {
  try {
    const r = await pool.query(
      `select id,
              name,
              code,
              duration_minutes,
              program,
              study_level,
              required_room_type,
              is_archived,
              archived_at,
              archived_by
       from courses
       order by code asc`
    );

    return res.json(r.rows);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Schéma de validation Zod pour la création de cours
 * 
 * Contraintes :
 * - name : 1 à 200 caractères
 * - code : 1 à 20 caractères, automatiquement converti en majuscules
 * - duration : Nombre entier positif (minutes)
 * - program : Maximum 100 caractères, optionnel (défaut: '')
 * - studyLevel : Maximum 100 caractères, optionnel (défaut: '')
 * - requiredRoomType : 'classe' ou 'labo', automatiquement converti en minuscules
 * 
 * Transformations automatiques :
 * - code : Converti en majuscules (ex: "inf1234" → "INF1234")
 * - requiredRoomType : Converti en minuscules (ex: "Classe" → "classe")
 * 
 * @type {z.ZodObject}
 */
const CreateCourseSchema = z.object({
  name: z.string().min(1).max(200),
  code: z.string().min(1).max(20).transform(val => val.toUpperCase()),
  duration: z.coerce.number().int().positive(),
  program: z.string().max(100).optional().default(''),
  studyLevel: z.string().max(100).optional().default(''),
  requiredRoomType: z.enum(['classe', 'labo']).transform(val => val.toLowerCase()),
});

/**
 * Route POST /api/courses - Crée un nouveau cours
 * 
 * Crée un cours avec validation stricte du payload.
 * Le code doit être unique dans le système (contrainte DB).
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'ra' (requireRole)
 * - Validation stricte du payload avec Zod
 * - Trimming des champs texte
 * 
 * Flux :
 * 1. Validation du payload avec CreateCourseSchema
 * 2. Insertion en base de données
 * 3. Retour du cours créé
 * 
 * Body attendu :
 * ```json
 * {
 *   "name": "Programmation Web",
 *   "code": "INF1234",
 *   "duration": 180,
 *   "program": "Informatique",
 *   "studyLevel": "Bac 2",
 *   "requiredRoomType": "labo"
 * }
 * ```
 * 
 * @route POST /api/courses
 * @access RA uniquement
 * @param {Object} req.body - Données du cours à créer
 * @returns {Object} 201 - Cours créé
 * @returns {Object} 400 - Payload invalide
 * @returns {Object} 409 - Code déjà utilisé (contrainte unique)
 * @returns {Object} 500 - Erreur serveur
 */
coursesRouter.post('/', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const parsed = CreateCourseSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  const { name, code, duration, program, studyLevel, requiredRoomType } = parsed.data;

  try {
    const insert = await pool.query(
      `insert into courses (name, code, duration_minutes, program, study_level, required_room_type)
       values ($1, $2, $3, $4, $5, $6)
       returning id,
                 name,
                 code,
                 duration_minutes,
                 program,
                 study_level,
                 required_room_type,
                 is_archived,
                 archived_at,
                 archived_by`,
      [name.trim(), code.trim(), duration, program?.trim() ?? '', studyLevel?.trim() ?? '', requiredRoomType.trim()]
    );

    return res.status(201).json(insert.rows[0]);
  } catch (err: any) {
    // Code PostgreSQL 23505 : violation de contrainte unique (code déjà utilisé)
    if (err?.code === '23505') {
      return res.status(409).json({ message: 'Code déjà utilisé.' });
    }
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route PATCH /api/courses/:id/unarchive - Désarchive un cours
 * 
 * Restaure un cours archivé en réinitialisant les champs d'archivage.
 * Le cours pourra à nouveau être utilisé dans les planifications.
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'ra' (requireRole)
 * 
 * Réinitialisation :
 * - is_archived : Passé à false
 * - archived_at : Remis à null
 * - archived_by : Remis à null
 * 
 * Flux :
 * 1. Validation de l'ID (doit être un entier)
 * 2. Réinitialisation des champs d'archivage (uniquement si is_archived = true)
 * 3. Retour du cours désarchivé
 * 
 * Règles métier :
 * - Seuls les cours archivés peuvent être désarchivés
 * - Toutes les métadonnées d'archivage sont effacées
 * 
 * @route PATCH /api/courses/:id/unarchive
 * @access RA uniquement
 * @param {number} req.params.id - ID du cours à désarchiver
 * @returns {Object} 200 - Cours désarchivé
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Cours introuvable ou non archivé
 * @returns {Object} 500 - Erreur serveur
 */
coursesRouter.patch('/:id/unarchive', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  try {
    const r = await pool.query(
      `update courses
       set is_archived = false,
           archived_at = null,
           archived_by = null
       where id = $1
         and is_archived = true
       returning id,
                 name,
                 code,
                 duration_minutes,
                 program,
                 study_level,
                 required_room_type,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id]
    );

    if (r.rowCount === 0) return res.status(404).json({ message: 'Cours introuvable ou non archivé.' });

    return res.json(r.rows[0]);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Schéma de validation Zod pour la modification de cours
 * 
 * Identique au schéma de création (CreateCourseSchema)
 * 
 * Contraintes :
 * - name : 1 à 200 caractères
 * - code : 1 à 20 caractères, automatiquement converti en majuscules
 * - duration : Nombre entier positif (minutes)
 * - program : Maximum 100 caractères, optionnel (défaut: '')
 * - studyLevel : Maximum 100 caractères, optionnel (défaut: '')
 * - requiredRoomType : 'classe' ou 'labo', automatiquement converti en minuscules
 * 
 * @type {z.ZodObject}
 */
const UpdateCourseSchema = z.object({
  name: z.string().min(1).max(200),
  code: z.string().min(1).max(20).transform((val) => val.toUpperCase()),
  duration: z.coerce.number().int().positive(),
  program: z.string().max(100).optional().default(''),
  studyLevel: z.string().max(100).optional().default(''),
  requiredRoomType: z.enum(['classe', 'labo']).transform((val) => val.toLowerCase()),
});

/**
 * Route PUT /api/courses/:id - Modifie un cours existant
 * 
 * Met à jour les informations d'un cours avec validation métier stricte.
 * Si le type de salle requis change, vérifie qu'aucune planification active
 * n'utilise une salle de l'ancien type (règle métier critique).
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'ra' (requireRole)
 * - Validation stricte du payload avec Zod
 * - Trimming des champs texte
 * 
 * Règles métier :
 * - Si required_room_type change, vérifier qu'aucune planification active
 *   n'utilise une salle de l'ancien type
 * - Exemple : Si un cours passe de 'labo' à 'classe', vérifier qu'aucune
 *   planification active n'utilise un labo pour ce cours
 * 
 * Flux :
 * 1. Validation de l'ID (doit être un entier)
 * 2. Validation du payload avec UpdateCourseSchema
 * 3. Récupération du type de salle actuel
 * 4. Si le type change : vérification des planifications actives
 * 5. Si conflit : retour erreur 409
 * 6. Sinon : mise à jour en base de données
 * 7. Retour du cours modifié
 * 
 * Body attendu :
 * ```json
 * {
 *   "name": "Programmation Web Avancée",
 *   "code": "INF1234",
 *   "duration": 180,
 *   "program": "Informatique",
 *   "studyLevel": "Bac 3",
 *   "requiredRoomType": "classe"
 * }
 * ```
 * 
 * @route PUT /api/courses/:id
 * @access RA uniquement
 * @param {number} req.params.id - ID du cours à modifier
 * @param {Object} req.body - Nouvelles données du cours
 * @returns {Object} 200 - Cours modifié
 * @returns {Object} 400 - ID ou payload invalide
 * @returns {Object} 404 - Cours introuvable ou archivé
 * @returns {Object} 409 - Code déjà utilisé OU conflit de type de salle
 * @returns {Object} 500 - Erreur serveur
 */
coursesRouter.put('/:id', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const parsed = UpdateCourseSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  const { name, code, duration, program, studyLevel, requiredRoomType } = parsed.data;

  try {
    // Récupérer le type actuel pour vérifier le changement
    const currentCourse = await pool.query(
      `select required_room_type from courses where id = $1 and is_archived = false`,
      [id]
    );

    if (currentCourse.rowCount === 0) return res.status(404).json({ message: 'Cours introuvable.' });

    const currentType = currentCourse.rows[0]?.required_room_type;
    
    // Vérification métier : si le type de salle change, vérifier les planifications actives
    if (currentType && requiredRoomType.trim().toLowerCase() !== currentType.trim().toLowerCase()) {
      // Le type requis change — vérifier qu'aucune planification active n'utilise une salle de l'ancien type
      const typeConflict = await pool.query(
        `SELECT 1
         FROM plannings p
         JOIN rooms r ON r.id = p.room_id
         WHERE p.course_id = $1
           AND p.status <> 'CANCELLED'
           AND LOWER(r.type) = LOWER($2)
         LIMIT 1`,
        [id, currentType]
      );

      if ((typeConflict.rowCount ?? 0) > 0) {
        return res.status(409).json({
          message: `Impossible de changer le type requis : des planifications actives utilisent une salle de type "${currentType}".`
        });
      }
    }

    const r = await pool.query(
      `update courses
       set name = $2,
           code = $3,
           duration_minutes = $4,
           program = $5,
           study_level = $6,
           required_room_type = $7
       where id = $1
         and is_archived = false
       returning id,
                 name,
                 code,
                 duration_minutes,
                 program,
                 study_level,
                 required_room_type,
                 is_archived,
                 archived_at,
                 archived_by`,
      [
        id,
        name.trim(),
        code.trim(),
        duration,
        program?.trim() ?? '',
        studyLevel?.trim() ?? '',
        requiredRoomType.trim(),
      ]
    );

    if (r.rowCount === 0) return res.status(404).json({ message: 'Cours introuvable.' });

    return res.json(r.rows[0]);
  } catch (err: any) {
    // Code PostgreSQL 23505 : violation de contrainte unique (code déjà utilisé)
    if (err?.code === '23505') {
      return res.status(409).json({ message: 'Code déjà utilisé.' });
    }
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route PATCH /api/courses/:id/archive - Archive un cours (soft delete)
 * 
 * Archive un cours en mettant à jour les champs d'archivage.
 * Le cours ne pourra plus être utilisé dans de nouvelles planifications.
 * 
 * Règle métier critique :
 * - Un cours ne peut être archivé que s'il n'est utilisé dans aucune planification active
 * - Les planifications annulées (status = 'CANCELLED') ne bloquent pas l'archivage
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'ra' (requireRole)
 * - Vérification d'utilisation avant archivage
 * 
 * Traçabilité :
 * - is_archived : Passé à true
 * - archived_at : Timestamp actuel (now())
 * - archived_by : ID de l'utilisateur qui effectue l'archivage
 * 
 * Flux :
 * 1. Validation de l'ID (doit être un entier)
 * 2. Vérification que le cours n'est pas utilisé dans une planification active
 * 3. Si utilisé : retour erreur 409
 * 4. Sinon : mise à jour des champs d'archivage
 * 5. Retour du cours archivé avec métadonnées
 * 
 * @route PATCH /api/courses/:id/archive
 * @access RA uniquement
 * @param {number} req.params.id - ID du cours à archiver
 * @returns {Object} 200 - Cours archivé avec métadonnées
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Cours introuvable ou déjà archivé
 * @returns {Object} 409 - Cours utilisé dans une planification active
 * @returns {Object} 500 - Erreur serveur
 */
coursesRouter.patch('/:id/archive', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const archivedBy = req.user?.id ?? null;

  try {
    // Vérification atomique : la clause NOT EXISTS fait partie de la MÊME requête UPDATE
    // que le changement d'état, ce qui élimine la fenêtre de race entre "vérifier
    // l'usage" et "archiver" (auparavant deux requêtes séparées sans verrou, où une
    // planification active pouvait être créée entre les deux).
    const r = await pool.query(
      `update courses
       set is_archived = true,
           archived_at = now(),
           archived_by = $2
       where id = $1
         and is_archived = false
         and not exists (
           select 1 from plannings where course_id = $1 and status <> 'CANCELLED'
         )
       returning id,
                 name,
                 code,
                 duration_minutes,
                 program,
                 study_level,
                 required_room_type,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id, archivedBy]
    );

    if (r.rowCount === 0) {
      // L'UPDATE n'a rien modifié : soit le cours n'existe pas / est déjà archivé,
      // soit il est utilisé activement. On distingue les deux pour un message clair.
      const exists = await pool.query('select is_archived from courses where id = $1', [id]);
      if (exists.rowCount === 0 || exists.rows[0].is_archived) {
        return res.status(404).json({ message: 'Cours introuvable.' });
      }
      return res.status(409).json({
        message: 'Impossible : ce cours est utilisé dans une planification active.'
      });
    }

    return res.json(r.rows[0]);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/** @} */
