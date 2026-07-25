/**
 * @file assignments_put.ts
 * @description Extension du routeur assignments pour la modification d'affectations existantes
 * 
 * Fonctionnalité principale :
 * - PUT /api/assignments/:id : Modification du professeur affecté à une planification
 * 
 * Règles métier implémentées :
 * - Validation de l'existence de l'affectation
 * - Vérification que la planification est active (status = 'PLANNED')
 * - Vérification que le nouveau professeur n'est pas archivé
 * - Disponibilité du professeur sur le créneau (non bloquant si aucune dispo définie)
 * - Détection de conflits horaires pour le nouveau professeur
 * - Optimisation : Si même professeur, pas de modification
 * 
 * Sécurité :
 * - Middleware d'authentification JWT requis
 * - Rôle 'ra' obligatoire
 * - Transaction PostgreSQL pour garantir l'atomicité
 * - Vérification complète avant modification
 * 
 * @module assignments_put
 * @requires express
 * @requires ../db.js
 * @requires ../middleware/auth.js
 * @requires ../middleware/rbac.js
 * @requires ./assignments.js
 * @requires ../services/assignmentCompatibilityService.js
 * @requires ../services/conflictService.js
 */

import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { assignmentsRouter } from './assignments.js';
import { checkProfessorConflict, hasProfessorAvailability, checkProfessorAvailability } from '../services/conflictService.js';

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
 * Route PUT /api/assignments/:id - Modifie le professeur affecté à une planification
 * 
 * Permet de changer le professeur assigné à une planification existante.
 * Toutes les règles métier sont vérifiées avant la modification.
 * 
 * Règles métier :
 * - Affectation doit exister
 * - Planification doit être active (status = 'PLANNED')
 * - Nouveau professeur ne doit pas être archivé
 * - Disponibilité du professeur sur le créneau (si des disponibilités sont définies)
 * - Pas de conflit horaire pour le nouveau professeur
 *
 * @route PUT /api/assignments/:id
 * @access RA uniquement
 * @param {number} req.params.id - ID de l'affectation à modifier
 * @param {number} req.body.professorId - ID du nouveau professeur
 * @returns {Object} 200 - Affectation modifiée
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Affectation, planification ou professeur introuvable
 * @returns {Object} 409 - Planification annulée, professeur archivé, non disponible ou conflit horaire
 * @returns {Object} 500 - Erreur serveur
 */
assignmentsRouter.put('/:id', requireAuth, requireRole(['admin', 'ra']), async (req: any, res: any) => {
  // ÉTAPE 1 : Validation de l'ID de l'affectation
  const id = toInt(req.params.id);
  // Si l'ID n'est pas un entier valide, retourner une erreur 400
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  // ÉTAPE 2 : Validation de l'ID du nouveau professeur
  const { professorId } = req.body;
  const parsedProfessorId = toInt(professorId);
  // Si l'ID du professeur n'est pas valide, retourner une erreur 400
  if (parsedProfessorId === null) return res.status(400).json({ message: 'Identifiant professeur invalide.' });

  // Obtenir une connexion dédiée pour la transaction
  const client = await pool.connect();
  try {
    // ÉTAPE 3 : Démarrer une transaction PostgreSQL
    // Garantit l'atomicité : soit tout réussit, soit tout est annulé
    await client.query('BEGIN');

    // ÉTAPE 4 : Récupérer l'affectation existante
    // Vérifier que l'affectation existe et récupérer ses données actuelles
    const existingAssignment = await client.query(
      `SELECT a.id, a.planning_id, a.professor_id
       FROM assignments a
       WHERE a.id = $1`,
      [id]
    );

    // Si l'affectation n'existe pas, annuler et retourner 404
    if (existingAssignment.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Affectation introuvable.' });
    }

    // Extraction des données de l'affectation existante
    const { planning_id: planningId, professor_id: currentProfessorId } = existingAssignment.rows[0];

    // OPTIMISATION : Si le nouveau professeur est le même que l'actuel, rien à faire
    // Évite les vérifications inutiles et retourne directement l'affectation
    if (currentProfessorId === parsedProfessorId) {
      await client.query('COMMIT');
      return res.json(existingAssignment.rows[0]);
    }

    // ÉTAPE 5 : Validation complète avec jointures multiples
    // Récupère toutes les données nécessaires pour les vérifications métier
    // CROSS JOIN utilisé pour combiner planification et nouveau professeur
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
         pr.id as professor_id,                 -- ID du nouveau professeur
         pr.is_archived as professor_archived,  -- Statut d'archivage du professeur
         pr.specialty as professor_specialty    -- Spécialité du professeur
       FROM plannings p
       JOIN courses c ON c.id = p.course_id    -- Jointure pour récupérer les infos du cours
       CROSS JOIN professors pr                 -- Produit cartésien pour combiner avec le professeur
       WHERE p.id = $1 AND pr.id = $2`,        -- Filtrage sur les IDs spécifiques
      [planningId, parsedProfessorId]
    );

    // Si aucune ligne retournée, soit la planification soit le professeur n'existe pas
    if (validation.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Planification ou professeur introuvable.' });
    }

    // Extraction des données de validation avec destructuration
    const { planning_status, professor_archived } = validation.rows[0];
    
    // RÈGLE MÉTIER 1 : Vérification du statut de la planification
    // Seules les planifications actives (PLANNED) peuvent être modifiées
    if (planning_status === 'CANCELLED') {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Impossible d\'affecter : planification annulée.' });
    }

    // RÈGLE MÉTIER 2 : Les professeurs archivés ne peuvent pas recevoir d'affectation
    // Protection de l'intégrité des données historiques
    if (professor_archived) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Professeur archivé : affectation impossible.' });
    }

    // Verrouille la ligne du professeur pour la durée de la transaction : sérialise les
    // vérifications de conflit/disponibilité concurrentes sur ce même professeur et évite
    // qu'une race condition ne laisse passer deux affectations chevauchantes.
    await client.query('SELECT 1 FROM professors WHERE id = $1 FOR UPDATE', [parsedProfessorId]);

    // RÈGLE MÉTIER 2.5 : Disponibilité du professeur (absente auparavant sur PUT,
    // contrairement à POST — voir DISPO_PROFESSEUR_VALIDATION.md)
    const { day_date, start_time, end_time } = validation.rows[0];
    const hasAvailabilityDefined = await hasProfessorAvailability(client, parsedProfessorId, day_date);
    if (hasAvailabilityDefined) {
      const isAvailable = await checkProfessorAvailability(client, parsedProfessorId, {
        date: day_date,
        startTime: start_time,
        endTime: end_time,
      });
      if (!isAvailable) {
        await client.query('ROLLBACK');
        return res.status(409).json({ message: 'Professeur non disponible pour cette date/plage.' });
      }
    }

    // RÈGLE MÉTIER 3 : Compatibilité spécialité professeur/cours
    // Alignée sur POST /assignments : la compatibilité professeur-cours est gérée côté
    // frontend comme suggestion (scoring). Le backend ne bloque pas sur la spécialité
    // pour laisser le RA décider — PUT bloquait auparavant alors que POST non, ce qui
    // permettait de contourner la règle en repassant par une création + suppression
    // plutôt qu'une modification, sans qu'aucune règle documentée ne justifie cet écart.

    // ÉTAPE 6 : Détection de conflits horaires pour le nouveau professeur
    // Vérifier que le nouveau professeur n'est pas déjà affecté à une autre séance au même moment
    // assignmentId passé pour exclure l'affectation actuelle de la recherche
    const hasConflict = await checkProfessorConflict(client, {
      professorId: parsedProfessorId,  // ID du nouveau professeur à vérifier
      planningId,                       // ID de la planification
      assignmentId: id,                 // ID de l'affectation actuelle (à exclure)
      timeSlot: {                       // Créneau horaire à vérifier
        date: validation.rows[0].day_date,        // Date de la séance
        startTime: validation.rows[0].start_time,  // Heure de début
        endTime: validation.rows[0].end_time       // Heure de fin
      }
    });

    // RÈGLE MÉTIER 4 : Un professeur ne peut pas être affecté à 2 séances simultanées
    // Protection contre les doubles affectations
    if (hasConflict) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Professeur indisponible (conflit horaire).' });
    }

    // ÉTAPE 7 : Mise à jour de l'affectation
    // Remplacer l'ancien professeur par le nouveau
    const updated = await client.query(
      `UPDATE assignments 
       SET professor_id = $1    -- Nouveau professeur
       WHERE id = $2             -- ID de l'affectation à modifier
       RETURNING id, planning_id, professor_id, created_at`,  // Retourner les données mises à jour
      [parsedProfessorId, id]
    );

    // ÉTAPE 8 : Validation de la transaction
    // Toutes les vérifications ont réussi, on valide définitivement
    await client.query('COMMIT');
    // Retourner 200 OK avec les données de l'affectation modifiée
    return res.json(updated.rows[0]);
  } catch (err: any) {
    // En cas d'erreur, annuler toutes les modifications de la transaction
    await client.query('ROLLBACK');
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
