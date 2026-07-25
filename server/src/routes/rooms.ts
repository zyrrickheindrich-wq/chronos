/**
 * @file rooms.ts
 * @description Routes de gestion des salles - CRUD complet avec archivage et validation métier
 * 
 * Ce module gère toutes les opérations liées aux salles du système.
 * Les salles sont utilisées dans les planifications et doivent respecter des contraintes métier strictes.
 * 
 * Fonctionnalités :
 * - Liste des salles (incluant archivées)
 * - Création de salle avec validation du nom unique
 * - Modification avec vérification de compatibilité des planifications
 * - Archivage avec vérification d'utilisation
 * - Désarchivage
 * - Suppression dure désactivée (soft delete uniquement)
 * 
 * Sécurité :
 * - Toutes les routes nécessitent authentification JWT (requireAuth)
 * - Toutes les routes nécessitent le rôle 'ra' (requireRole)
 * - Validation stricte avec Zod
 * 
 * Règles métier :
 * - Nom de salle unique (contrainte DB)
 * - Type de salle : 'classe' ou 'labo'
 * - Capacité > 0 (contrainte DB)
 * - Impossible d'archiver une salle utilisée dans une planification active
 * - Impossible de changer le type si des planifications actives exigent l'ancien type
 * - Suppression dure interdite (405 Method Not Allowed)
 * 
 * Archivage :
 * - Soft delete : is_archived = true
 * - Traçabilité : archived_at (timestamp), archived_by (user_id)
 * - Vérification d'utilisation avant archivage
 * 
 * Endpoints :
 * - GET /api/rooms : Liste toutes les salles
 * - POST /api/rooms : Crée une nouvelle salle
 * - PUT /api/rooms/:id : Modifie une salle
 * - PATCH /api/rooms/:id/archive : Archive une salle
 * - PATCH /api/rooms/:id/unarchive : Désarchive une salle
 * - DELETE /api/rooms/:id : Interdite (405)
 * 
 * @module routes/rooms
 * @defgroup room_routes Routes de salles
 * @ingroup room_routes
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
 * Router Express pour les routes salles
 * Toutes les routes nécessitent authentification et rôle ra
 * @type {express.Router}
 */
export const roomsRouter = Router();

/**
 * Convertit une valeur inconnue en entier
 * 
 * Utilisée pour valider les paramètres d'URL (ex: /rooms/:id)
 * Retourne null si la conversion échoue pour faciliter la validation
 * 
 * @param {unknown} v - Valeur à convertir (généralement req.params.id)
 * @returns {number|null} Entier valide ou null si conversion impossible
 * 
 * @example
 * toInt("123") // retourne 123
 * toInt("abc") // retourne null
 */
function toInt(v: unknown) {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return Number.isInteger(n) ? n : null;
}

/**
 * Route GET /api/rooms - Récupère la liste de toutes les salles
 * 
 * @route GET /api/rooms
 * @access RA uniquement
 * @returns {Array<Object>} 200 - Liste des salles triées par nom
 * @returns {Object} 500 - Erreur serveur
 */
roomsRouter.get('/', requireAuth, requireRole(['admin', 'ra']), async (_req, res) => {
  try {
    const r = await pool.query(
      `select id,
              name,
              type,
              capacity,
              is_archived,
              archived_at,
              archived_by
       from rooms
       order by name asc`
    );

    return res.json(r.rows);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Schéma de validation Zod pour la création de salle
 * @type {z.ZodObject}
 */
const CreateRoomSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['classe', 'labo']).transform(val => val.toLowerCase()),
  capacity: z.coerce.number().int().positive(),
});

/**
 * Route POST /api/rooms - Crée une nouvelle salle
 * 
 * @route POST /api/rooms
 * @access RA uniquement
 * @param {Object} req.body - Données de la salle
 * @returns {Object} 201 - Salle créée
 * @returns {Object} 400 - Payload ou capacité invalide
 * @returns {Object} 409 - Nom déjà utilisé
 * @returns {Object} 500 - Erreur serveur
 */
roomsRouter.post('/', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const parsed = CreateRoomSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  const { name, type, capacity } = parsed.data;

  try {
    const insert = await pool.query(
      `insert into rooms (name, type, capacity)
       values ($1, $2, $3)
       returning id,
                 name,
                 type,
                 capacity,
                 is_archived,
                 archived_at,
                 archived_by`,
      [name.trim(), type.trim(), capacity]
    );

    return res.status(201).json(insert.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ message: 'Nom déjà utilisé.' });
    if (err?.code === '23514') return res.status(400).json({ message: 'Capacité invalide.' });
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Schéma de validation Zod pour la modification de salle
 * @type {z.ZodObject}
 */
const UpdateRoomSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.string().min(1).max(20),
  capacity: z.coerce.number().int().positive(),
});

roomsRouter.put('/:id', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const parsed = UpdateRoomSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  const { name, type, capacity } = parsed.data;

  try {
    const archivedCheck = await pool.query(
      `select is_archived, type
       from rooms
       where id = $1`,
      [id]
    );

    if (archivedCheck.rowCount === 0) return res.status(404).json({ message: 'Salle introuvable.' });
    if (archivedCheck.rows[0]?.is_archived) return res.status(409).json({ message: 'Salle archivée : modification impossible.' });

    const currentType = archivedCheck.rows[0]?.type;
    if (currentType && type.trim().toLowerCase() !== currentType.trim().toLowerCase()) {
      // Le type change — vérifier qu'aucune planification active n'utilise cette salle
      // avec un cours qui exige l'ancien type
      const typeConflict = await pool.query(
        `SELECT 1
         FROM plannings p
         JOIN courses c ON c.id = p.course_id
         WHERE p.room_id = $1
           AND p.status <> 'CANCELLED'
           AND LOWER(c.required_room_type) = LOWER($2)
         LIMIT 1`,
        [id, currentType]
      );

      if ((typeConflict.rowCount ?? 0) > 0) {
        return res.status(409).json({
          message: `Impossible de changer le type : des planifications actives exigent une salle de type "${currentType}".`
        });
      }
    }

    const r = await pool.query(
      `update rooms
       set name = $2,
           type = $3,
           capacity = $4
       where id = $1
       returning id,
                 name,
                 type,
                 capacity,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id, name.trim(), type.trim(), capacity]
    );

    if (r.rowCount === 0) return res.status(404).json({ message: 'Salle introuvable.' });

    return res.json(r.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ message: 'Nom déjà utilisé.' });
    if (err?.code === '23514') return res.status(400).json({ message: 'Capacité invalide.' });
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route PATCH /api/rooms/:id/archive - Archive une salle (soft delete)
 * 
 * Règle métier : Une salle ne peut être archivée que si elle n'est utilisée
 * dans aucune planification active (status ≠ 'CANCELLED')
 * 
 * @route PATCH /api/rooms/:id/archive
 * @access RA uniquement
 * @param {number} req.params.id - ID de la salle
 * @returns {Object} 200 - Salle archivée
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Salle introuvable
 * @returns {Object} 409 - Salle utilisée dans planification active
 * @returns {Object} 500 - Erreur serveur
 */
roomsRouter.patch('/:id/archive', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const archivedBy = req.user?.id ?? null;

  try {
    // Vérification atomique : la clause NOT EXISTS fait partie de la MÊME requête UPDATE
    // que le changement d'état, ce qui élimine la fenêtre de race entre "vérifier
    // l'usage" et "archiver" (voir courses.ts pour le même pattern).
    const r = await pool.query(
      `update rooms
       set is_archived = true,
           archived_at = now(),
           archived_by = $2
       where id = $1
         and is_archived = false
         and not exists (
           select 1 from plannings where room_id = $1 and status <> 'CANCELLED'
         )
       returning id,
                 name,
                 type,
                 capacity,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id, archivedBy]
    );

    if (r.rowCount === 0) {
      const exists = await pool.query('select is_archived from rooms where id = $1', [id]);
      if (exists.rowCount === 0 || exists.rows[0].is_archived) {
        return res.status(404).json({ message: 'Salle introuvable.' });
      }
      return res.status(409).json({
        message: 'Impossible : cette salle est utilisée dans une planification active.'
      });
    }

    return res.json(r.rows[0]);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route PATCH /api/rooms/:id/unarchive - Désarchive une salle
 * 
 * @route PATCH /api/rooms/:id/unarchive
 * @access RA uniquement
 * @param {number} req.params.id - ID de la salle
 * @returns {Object} 200 - Salle désarchivée
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Salle introuvable ou non archivée
 * @returns {Object} 500 - Erreur serveur
 */
roomsRouter.patch('/:id/unarchive', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  try {
    const r = await pool.query(
      `update rooms
       set is_archived = false,
           archived_at = null,
           archived_by = null
       where id = $1
         and is_archived = true
       returning id,
                 name,
                 type,
                 capacity,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id]
    );

    if (r.rowCount === 0) return res.status(404).json({ message: 'Salle introuvable ou non archivée.' });

    return res.json(r.rows[0]);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('[PATCH /rooms/:id/unarchive] error:', err);
    return res.status(500).json({ message: 'Erreur serveur lors de la désarchivage.' });
  }
});

/**
 * Route DELETE /api/rooms/:id - Suppression dure interdite
 * 
 * La suppression dure est désactivée pour préserver l'intégrité des données.
 * Utilisez PATCH /api/rooms/:id/archive pour archiver une salle (soft delete).
 * 
 * @route DELETE /api/rooms/:id
 * @access RA uniquement
 * @returns {Object} 405 - Méthode non autorisée
 */
roomsRouter.delete('/:id', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  return res.status(405).json({ message: "Méthode non autorisée. Utilisez l'archivage." });
});

/** @} */
