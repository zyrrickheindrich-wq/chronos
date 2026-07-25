/**
 * @file conflictService.ts
 * @description Service de gestion des conflits - Logique métier extraite des routes
 * 
 * Ce service centralise toute la logique de détection de conflits horaires pour garantir
 * la cohérence du système de planification. Il est utilisé par les routes assignments et plannings.
 * 
 * Fonctionnalités principales :
 * - Détection des conflits horaires professeur (chevauchement de créneaux)
 * - Détection des conflits de salle (double réservation)
 * - Validation des disponibilités professeur
 * - Gestion des exclusions (modification d'une planification existante)
 * 
 * Algorithme de détection de conflit :
 * Deux créneaux [startA, endA] et [startB, endB] sont en conflit si :
 * (startA < endB) AND (startB < endA)
 * 
 * Cas d'usage :
 * - Création de planification : Vérifie disponibilité salle
 * - Affectation professeur : Vérifie disponibilité et compatibilité
 * - Modification planification : Exclut la planification actuelle de la vérification
 * 
 * Performance :
 * - Requêtes SQL optimisées avec index appropriés
 * - Utilisation de LIMIT 1 pour arrêter la recherche au premier conflit
 * - Paramétrisation pour éviter l'injection SQL
 * 
 * @module conflictService
 * @defgroup conflict_services Services de conflits
 * @ingroup conflict_services
 * @{
 * @exports TimeSlot
 * @exports ConflictCheck
 * @exports checkProfessorConflict
 * @exports checkRoomConflict
 * @exports hasProfessorAvailability
 * @exports checkProfessorAvailability
 */

export interface TimeSlot {
  date: string;
  startTime: string;
  endTime: string;
}

export interface ConflictCheck {
  professorId: number;
  planningId?: number;
  assignmentId?: number;
  timeSlot: TimeSlot;
}

/**
 * @brief Vérifie si un professeur a un conflit d'horaire pour un créneau donné
 * 
 * Cette fonction interroge la base de données pour détecter si un professeur
 * est déjà affecté à un autre cours sur un créneau qui chevauche le créneau demandé.
 * Utilise l'algorithme : (startA < endB) AND (startB < endA)
 * 
 * @param client Client de connexion PostgreSQL
 * @param check Objet contenant professorId, timeSlot et IDs optionnels à exclure
 * @returns true si un conflit est détecté, false sinon
 * 
 * @example
 * const hasConflict = await checkProfessorConflict(client, {
 *   professorId: 1,
 *   timeSlot: { date: '2026-03-24', startTime: '09:00', endTime: '11:00' }
 * });
 * 
 * @see ConflictCheck
 * @see TimeSlot
 */
export async function checkProfessorConflict(
  client: any,
  check: ConflictCheck
): Promise<boolean> {
  const { professorId, planningId, assignmentId, timeSlot } = check;
  
  let whereClause = `a.professor_id = $1
    AND p.day_date = $2
    AND p.status <> 'CANCELLED'
    AND (
      (p.start_time < $3 AND p.end_time > $3) OR
      (p.start_time < $4 AND p.end_time > $4) OR
      (p.start_time >= $3 AND p.start_time < $4)
    )`;
  
  const params: any[] = [
    professorId,
    timeSlot.date,
    timeSlot.startTime,
    timeSlot.endTime
  ];
  
  let paramIndex = 5;
  
  if (planningId) {
    whereClause += ` AND p.id != $${paramIndex}`;
    params.push(planningId);
    paramIndex++;
  }
  
  if (assignmentId) {
    whereClause += ` AND a.id != $${paramIndex}`;
    params.push(assignmentId);
  }

  const conflict = await client.query(`
    SELECT 1
    FROM assignments a
    JOIN plannings p ON p.id = a.planning_id
    WHERE ${whereClause}
    LIMIT 1
  `, params);

  return (conflict.rowCount ?? 0) > 0;
}

/**
 * @brief Vérifie si une salle est disponible pour un créneau donné
 * 
 * Cette fonction interroge la base de données pour détecter si une salle
 * est déjà réservée sur un créneau qui chevauche le créneau demandé.
 * Les planifications annulées (CANCELLED) sont ignorées.
 * 
 * @param client Client de connexion PostgreSQL
 * @param roomId Identifiant unique de la salle
 * @param timeSlot Créneau horaire à vérifier (date, startTime, endTime)
 * @param excludePlanningId ID de planification à exclure (pour modification)
 * @returns true si un conflit est détecté, false sinon
 * 
 * @example
 * const hasConflict = await checkRoomConflict(client, 1, {
 *   date: '2026-03-24',
 *   startTime: '09:00',
 *   endTime: '11:00'
 * });
 * if (hasConflict) {
 *   console.log('Salle déjà occupée');
 * }
 * 
 * @see TimeSlot
 */
export async function checkRoomConflict(
  client: any,
  roomId: number,
  timeSlot: TimeSlot,
  excludePlanningId?: number
): Promise<boolean> {
  let whereClause = `room_id = $1 
    AND day_date = $2 
    AND status != 'CANCELLED'
    AND (
      (start_time < $3 AND end_time > $3) OR
      (start_time < $4 AND end_time > $4) OR
      (start_time >= $3 AND start_time < $4)
    )`;
  
  const params: any[] = [
    roomId,
    timeSlot.date,
    timeSlot.startTime,
    timeSlot.endTime
  ];
  
  if (excludePlanningId) {
    whereClause += ` AND id != $5`;
    params.push(excludePlanningId);
  }

  const conflict = await client.query(`
    SELECT 1
    FROM plannings
    WHERE ${whereClause}
    LIMIT 1
  `, params);

  return (conflict.rowCount ?? 0) > 0;
}

/**
 * @brief Vérifie si un professeur a des disponibilités définies
 * 
 * Cette fonction vérifie si le professeur a au moins une disponibilité
 * enregistrée dans le système. Si aucune disponibilité n'est définie,
 * le professeur est considéré comme disponible à tout moment.
 * 
 * @param client Client de connexion PostgreSQL
 * @param professorId Identifiant unique du professeur
 * @param date Date à vérifier (format YYYY-MM-DD)
 * @returns true si le professeur a des disponibilités définies, false sinon
 * 
 * @example
 * const hasAvailability = await hasProfessorAvailability(client, 1, '2026-03-24');
 * if (!hasAvailability) {
 *   // Professeur disponible par défaut
 * }
 */
export async function hasProfessorAvailability(
  client: any,
  professorId: number,
  date: string
): Promise<boolean> {
  const availabilityEnabled = await client.query(`
    SELECT 1
    FROM professor_availability pa
    WHERE pa.professor_id = $1
    LIMIT 1
  `, [professorId]);

  return (availabilityEnabled.rowCount ?? 0) > 0;
}

/**
 * @brief Vérifie si un professeur est disponible pour un créneau spécifique
 * 
 * Cette fonction vérifie si le professeur a défini une disponibilité
 * qui couvre le créneau horaire demandé. Le créneau de disponibilité
 * doit englober complètement le créneau de la planification.
 * 
 * @param client Client de connexion PostgreSQL
 * @param professorId Identifiant unique du professeur
 * @param timeSlot Créneau horaire à vérifier (date, startTime, endTime)
 * @returns true si le professeur est disponible, false sinon
 * 
 * @example
 * const isAvailable = await checkProfessorAvailability(client, 1, {
 *   date: '2026-03-24',
 *   startTime: '09:00',
 *   endTime: '11:00'
 * });
 * if (!isAvailable) {
 *   return res.status(400).json({ message: 'Professeur non disponible' });
 * }
 * 
 * @see TimeSlot
 * @see hasProfessorAvailability
 */
export async function checkProfessorAvailability(
  client: any,
  professorId: number,
  timeSlot: TimeSlot
): Promise<boolean> {
  // Confinement total : la disponibilité doit englober entièrement le créneau demandé
  // (pas juste chevaucher), conformément à DISPO_PROFESSEUR_VALIDATION.md.
  const availability = await client.query(`
    SELECT 1
    FROM professor_availability pa
    WHERE pa.professor_id = $1
      AND pa.day_date = $2
      AND pa.start_time <= $3
      AND pa.end_time >= $4
    LIMIT 1
  `, [
    professorId,
    timeSlot.date,
    timeSlot.startTime,
    timeSlot.endTime
  ]);

  return (availability.rowCount ?? 0) > 0;
}

/** @} */
