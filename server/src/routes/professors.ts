/**
 * @file professors.ts
 * @description Routes de gestion des professeurs et disponibilités - CRUD complet avec archivage
 * 
 * Ce module gère toutes les opérations liées aux professeurs et leurs disponibilités.
 * Les professeurs sont affectés aux planifications via le système d'assignments.
 * 
 * Fonctionnalités :
 * - Liste des professeurs (incluant archivés)
 * - Création de professeur avec spécialité
 * - Modification des informations professeur
 * - Gestion des disponibilités (créneaux horaires)
 * - Archivage avec vérification d'affectation
 * - Désarchivage
 * 
 * Sécurité :
 * - Toutes les routes nécessitent authentification JWT (requireAuth)
 * - Toutes les routes nécessitent le rôle 'ra' (requireRole)
 * - Validation stricte avec Zod
 * 
 * Règles métier :
 * - Spécialité utilisée pour matching avec cours
 * - Disponibilités définies par créneaux (date, heure début, heure fin)
 * - Impossible d'archiver un professeur affecté à une planification active
 * - Email optionnel mais doit être valide si fourni
 * 
 * Archivage :
 * - Soft delete : is_archived = true
 * - Traçabilité : archived_at (timestamp), archived_by (user_id)
 * - Vérification d'affectation avant archivage
 * 
 * Endpoints :
 * - GET /api/professors : Liste tous les professeurs
 * - GET /api/professors/:id/availability : Disponibilités d'un professeur
 * - POST /api/professors/:id/availability : Ajoute une disponibilité
 * - DELETE /api/professors/:id/availability/:availabilityId : Supprime une disponibilité
 * - POST /api/professors : Crée un nouveau professeur
 * - PUT /api/professors/:id : Modifie un professeur
 * - PATCH /api/professors/:id/archive : Archive un professeur
 * - PATCH /api/professors/:id/unarchive : Désarchive un professeur
 * 
 * @module routes/professors
 * @defgroup professor_routes Routes de professeurs
 * @ingroup professor_routes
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
 * Router Express pour les routes professeurs
 * @type {express.Router}
 */
export const professorsRouter = Router();

/**
 * Convertit une valeur inconnue en entier
 * @param {unknown} v - Valeur à convertir
 * @returns {number|null} Entier valide ou null
 */
function toInt(v: unknown) {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return Number.isInteger(n) ? n : null;
}

/**
 * Schéma de validation Zod pour création de disponibilité
 * @type {z.ZodObject}
 */
const AvailabilityCreateSchema = z.object({
  dayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  endTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
});

/**
 * Schéma de validation Zod pour email optionnel
 * @type {z.ZodUnion}
 */
const OptionalEmailSchema = z.union([z.string().trim().email().max(255), z.literal('')]).optional();

/**
 * Route GET /api/professors - Récupère la liste de tous les professeurs
 * @route GET /api/professors
 * @access RA uniquement
 * @returns {Array<Object>} 200 - Liste des professeurs triés par nom
 * @returns {Object} 500 - Erreur serveur
 */
professorsRouter.get('/', requireAuth, requireRole(['admin', 'ra']), async (_req, res) => {
  try {
    const r = await pool.query(
      `select id,
              first_name,
              last_name,
              email,
              specialty,
              is_archived,
              archived_at,
              archived_by
       from professors
       order by last_name asc, first_name asc`
    );

    return res.json(r.rows);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route GET /api/professors/:id/availability - Récupère les disponibilités d'un professeur
 * @route GET /api/professors/:id/availability
 * @access RA uniquement
 * @param {number} req.params.id - ID du professeur
 * @returns {Array<Object>} 200 - Liste des disponibilités triées par date et heure
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Professeur introuvable
 * @returns {Object} 500 - Erreur serveur
 */
professorsRouter.get('/:id/availability', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const professorId = toInt(req.params.id);
  if (professorId === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  try {
    const exists = await pool.query('select 1 from professors where id = $1 limit 1', [professorId]);
    if (exists.rowCount === 0) return res.status(404).json({ message: 'Professeur introuvable.' });

    const r = await pool.query(
      `select id,
              professor_id,
              day_date,
              start_time,
              end_time
       from professor_availability
       where professor_id = $1
       order by day_date asc, start_time asc`,
      [professorId]
    );

    return res.json(r.rows);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route POST /api/professors/:id/availability - Ajoute une disponibilité pour un professeur
 * 
 * Règles métier :
 * - Heure de fin doit être après heure de début
 * - Pas de chevauchement avec disponibilités existantes
 * - Professeur ne doit pas être archivé
 * 
 * @route POST /api/professors/:id/availability
 * @access RA uniquement
 * @param {number} req.params.id - ID du professeur
 * @param {Object} req.body - Créneau de disponibilité
 * @returns {Object} 201 - Disponibilité créée
 * @returns {Object} 400 - ID ou payload invalide, heure de fin avant début
 * @returns {Object} 404 - Professeur introuvable
 * @returns {Object} 409 - Professeur archivé ou conflit de créneau
 * @returns {Object} 500 - Erreur serveur
 */
professorsRouter.post('/:id/availability', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const professorId = toInt(req.params.id);
  if (professorId === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const parsed = AvailabilityCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  const { dayDate, startTime, endTime } = parsed.data;
  if (startTime >= endTime) {
    return res.status(400).json({ message: "L'heure de fin doit être après l'heure de début." });
  }

  try {
    const exists = await pool.query('select is_archived from professors where id = $1', [professorId]);
    if (exists.rowCount === 0) return res.status(404).json({ message: 'Professeur introuvable.' });
    if (exists.rows[0]?.is_archived) return res.status(409).json({ message: 'Professeur archivé : modification impossible.' });

    const overlap = await pool.query(
      `select 1
       from professor_availability pa
       where pa.professor_id = $1
         and pa.day_date = $2::date
         and not ($4::time <= pa.start_time or $3::time >= pa.end_time)
       limit 1`,
      [professorId, dayDate, startTime, endTime]
    );

    if ((overlap.rowCount ?? 0) > 0) {
      return res.status(409).json({ message: 'Conflit : disponibilité existante sur ce créneau.' });
    }

    const insert = await pool.query(
      `insert into professor_availability (professor_id, day_date, start_time, end_time)
       values ($1, $2::date, $3::time, $4::time)
       returning id,
                 professor_id,
                 day_date,
                 start_time,
                 end_time`,
      [professorId, dayDate, startTime, endTime]
    );

    return res.status(201).json(insert.rows[0]);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route DELETE /api/professors/:id/availability/:availabilityId - Supprime une disponibilité
 * 
 * @route DELETE /api/professors/:id/availability/:availabilityId
 * @access RA uniquement
 * @param {number} req.params.id - ID du professeur
 * @param {number} req.params.availabilityId - ID de la disponibilité
 * @returns {void} 204 - Disponibilité supprimée
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Professeur ou disponibilité introuvable
 * @returns {Object} 409 - Professeur archivé
 * @returns {Object} 500 - Erreur serveur
 */
professorsRouter.delete('/:id/availability/:availabilityId', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const professorId = toInt(req.params.id);
  const availabilityId = toInt(req.params.availabilityId);
  if (professorId === null) return res.status(400).json({ message: 'Identifiant invalide.' });
  if (availabilityId === null) return res.status(400).json({ message: 'Identifiant de disponibilité invalide.' });

  try {
    const exists = await pool.query('select is_archived from professors where id = $1', [professorId]);
    if (exists.rowCount === 0) return res.status(404).json({ message: 'Professeur introuvable.' });
    if (exists.rows[0]?.is_archived) return res.status(409).json({ message: 'Professeur archivé : modification impossible.' });

    const del = await pool.query(
      `delete from professor_availability
       where id = $1
         and professor_id = $2
       returning id`,
      [availabilityId, professorId]
    );

    if (del.rowCount === 0) return res.status(404).json({ message: 'Disponibilité introuvable.' });
    return res.status(204).send();
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Schéma de validation Zod pour création de professeur
 * @type {z.ZodObject}
 */
const CreateProfessorSchema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  email: OptionalEmailSchema,
  specialty: z.string().min(1).max(100),
});

/**
 * Route POST /api/professors - Crée un nouveau professeur
 * @route POST /api/professors
 * @access RA uniquement
 * @param {Object} req.body - Données du professeur
 * @returns {Object} 201 - Professeur créé
 * @returns {Object} 400 - Payload invalide
 * @returns {Object} 500 - Erreur serveur
 */
professorsRouter.post('/', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const parsed = CreateProfessorSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  const { firstName, lastName, email, specialty } = parsed.data;

  try {
    const insert = await pool.query(
      `insert into professors (first_name, last_name, email, specialty)
       values ($1, $2, $3, $4)
       returning id,
                 first_name,
                 last_name,
                 email,
                 specialty,
                 is_archived,
                 archived_at,
                 archived_by`,
      [firstName.trim(), lastName.trim(), email?.trim() || null, specialty.trim()]
    );

    return res.status(201).json(insert.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') {
      return res.status(409).json({ message: 'Email déjà utilisé.' });
    }
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route PATCH /api/professors/:id/unarchive - Désarchive un professeur
 * @route PATCH /api/professors/:id/unarchive
 * @access RA uniquement
 * @param {number} req.params.id - ID du professeur
 * @returns {Object} 200 - Professeur désarchivé
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Professeur introuvable ou non archivé
 * @returns {Object} 500 - Erreur serveur
 */
professorsRouter.patch('/:id/unarchive', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  try {
    const r = await pool.query(
      `update professors
       set is_archived = false,
           archived_at = null,
           archived_by = null
       where id = $1
         and is_archived = true
       returning id,
                 first_name,
                 last_name,
                 email,
                 specialty,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id]
    );

    if (r.rowCount === 0) return res.status(404).json({ message: 'Professeur introuvable ou non archivé.' });

    return res.json(r.rows[0]);
  } catch (err: any) {
    // Code 23505 : l'email de ce professeur (choisi à l'archivage) est désormais
    // partagé avec un autre professeur actif — le désarchivage est refusé plutôt que
    // de recréer silencieusement un doublon d'email.
    if (err?.code === '23505') {
      return res.status(409).json({ message: 'Impossible : cet email est désormais utilisé par un autre professeur.' });
    }
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Schéma de validation Zod pour modification de professeur
 * @type {z.ZodObject}
 */
const UpdateProfessorSchema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  email: OptionalEmailSchema,
  specialty: z.string().min(1).max(100),
});

/**
 * Route PUT /api/professors/:id - Modifie un professeur existant
 * @route PUT /api/professors/:id
 * @access RA uniquement
 * @param {number} req.params.id - ID du professeur
 * @param {Object} req.body - Nouvelles données du professeur
 * @returns {Object} 200 - Professeur modifié
 * @returns {Object} 400 - ID ou payload invalide
 * @returns {Object} 404 - Professeur introuvable ou archivé
 * @returns {Object} 500 - Erreur serveur
 */
professorsRouter.put('/:id', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const parsed = UpdateProfessorSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  const { firstName, lastName, email, specialty } = parsed.data;

  try {
    const r = await pool.query(
      `update professors
       set first_name = $2,
           last_name = $3,
           email = $4,
           specialty = $5
       where id = $1
         and is_archived = false
       returning id,
                 first_name,
                 last_name,
                 email,
                 specialty,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id, firstName.trim(), lastName.trim(), email?.trim() || null, specialty.trim()]
    );

    if (r.rowCount === 0) return res.status(404).json({ message: 'Professeur introuvable.' });

    return res.json(r.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') {
      return res.status(409).json({ message: 'Email déjà utilisé.' });
    }
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route PATCH /api/professors/:id/archive - Archive un professeur (soft delete)
 * 
 * Règle métier : Un professeur ne peut être archivé que s'il n'est affecté
 * à aucune planification active (status ≠ 'CANCELLED')
 * 
 * @route PATCH /api/professors/:id/archive
 * @access RA uniquement
 * @param {number} req.params.id - ID du professeur
 * @returns {Object} 200 - Professeur archivé
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Professeur introuvable
 * @returns {Object} 409 - Professeur affecté à planification active
 * @returns {Object} 500 - Erreur serveur
 */
professorsRouter.patch('/:id/archive', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const archivedBy = req.user?.id ?? null;

  try {
    // Vérification atomique : la clause NOT EXISTS fait partie de la MÊME requête UPDATE
    // que le changement d'état, ce qui élimine la fenêtre de race entre "vérifier
    // l'usage" et "archiver" (voir courses.ts pour le même pattern).
    const r = await pool.query(
      `update professors
       set is_archived = true,
           archived_at = now(),
           archived_by = $2
       where id = $1
         and is_archived = false
         and not exists (
           select 1
           from assignments a
           join plannings p on p.id = a.planning_id
           where a.professor_id = $1 and p.status <> 'CANCELLED'
         )
       returning id,
                 first_name,
                 last_name,
                 email,
                 specialty,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id, archivedBy]
    );

    if (r.rowCount === 0) {
      const exists = await pool.query('select is_archived from professors where id = $1', [id]);
      if (exists.rowCount === 0 || exists.rows[0].is_archived) {
        return res.status(404).json({ message: 'Professeur introuvable.' });
      }
      return res.status(409).json({
        message: 'Impossible : ce professeur est affecté à une planification active.'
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
