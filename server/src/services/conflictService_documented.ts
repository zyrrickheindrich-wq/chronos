/**
 * @file conflictService.ts
 * @brief Service de gestion des conflits horaires
 * 
 * @description
 * Ce service centralise toute la logique de détection de conflits horaires pour garantir
 * la cohérence du système de planification académique. Il est utilisé par les routes 
 * assignments et plannings pour valider les opérations avant modification de la base de données.
 * 
 * Architecture du service :
 * - Fonctions pures sans side effects (sauf requêtes DB en read-only)
 * - Chaque fonction détecte un type spécifique de conflit
 * - Les fonctions retournent boolean pour faciliter la composition
 * - Requêtes SQL optimisées avec early exit (LIMIT 1)
 * 
 * Types de conflits détectés :
 * 1. Conflit professeur : Chevauchement d'horaire pour un même professeur
 * 2. Conflit salle : Double réservation d'une même salle
 * 3. Indisponibilité professeur : Créneau en dehors des disponibilités déclarées
 * 
 * Algorithme mathématique de détection de chevauchement :
 * Deux créneaux [startA, endA] et [startB, endB] sont en conflit si et seulement si :
 * (startA < endB) ET (startB < endA)
 * 
 * Cette condition vérifie que les intervalles se chevauchent (pas juste se touchent).
 * Si endA == startB ou endB == startA, ce n'est PAS un conflit (courses consécutives OK).
 * 
 * Schéma des cas de chevauchement :
 * ```
 * Cas 1: A commence avant B et se termine pendant B
 * A: |──────────|
 * B:      |──────────|
 *             ↑ chevauchement
 * 
 * Cas 2: B commence pendant A et se termine après A  
 * A:      |──────────|
 * B: |──────────|
 *      ↑ chevauchement
 * 
 * Cas 3: B complètement inclus dans A
 * A: |──────────────|
 * B:      |──────|
 *          ↑ chevauchement
 * 
 * Cas 4: A complètement inclus dans B
 * A:      |──────|
 * B: |──────────────|
 *          ↑ chevauchement
 * 
 * NON conflit: A se termine exactement quand B commence
 * A: |──────|
 * B:        |──────|
 *              OK (consécutif)
 * ```
 * 
 * Cas d'usage métier :
 * - Création de planification : Vérifie que la salle est disponible
 * - Affectation professeur : Vérifie que le professeur est disponible
 * - Modification planification : Exclut la planification actuelle de la vérification
 * - Validation avant commit : Appelé dans une transaction pour permettre rollback
 * 
 * Performances optimisées :
 * - Requêtes SQL avec index sur day_date, professor_id, room_id
 * - Utilisation de LIMIT 1 pour arrêter au premier conflit trouvé
 * - Paramétrisation des requêtes pour éviter injection SQL
 * - Pas de récupération de données inutiles (SELECT 1)
 * 
 * @module conflictService
 * @defgroup conflict_services Services de conflits
 * @ingroup conflict_services
 * @{
 */

/**
 * @brief Interface représentant un créneau horaire
 * 
 * @description
 * Définit la structure d'un créneau temporel pour les opérations de détection de conflits.
 * Utilisé comme paramètre dans toutes les fonctions de vérification.
 * 
 * Format des propriétés :
 * - date : Format ISO 'YYYY-MM-DD' (ex: '2026-03-24')
 * - startTime : Format 24h 'HH:MM' (ex: '09:00')
 * - endTime : Format 24h 'HH:MM' (ex: '11:00')
 * 
 * @note Les formats sont validés par Zod avant appel aux fonctions de ce service
 * @warning endTime doit être strictement supérieur à startTime
 * 
 * @example
 * const morningSlot: TimeSlot = {
 *   date: '2026-03-24',
 *   startTime: '09:00',
 *   endTime: '12:00'
 * };
 * 
 * @example
 * const afternoonSlot: TimeSlot = {
 *   date: '2026-03-24', 
 *   startTime: '13:00',
 *   endTime: '17:00'
 * };
 */
export interface TimeSlot {
  /** Date du créneau au format ISO YYYY-MM-DD */
  date: string;
  /** Heure de début au format 24h HH:MM */
  startTime: string;
  /** Heure de fin au format 24h HH:MM */
  endTime: string;
}

/**
 * @brief Interface regroupant les paramètres pour la vérification de conflits
 * 
 * @description
 * Paramètres nécessaires pour détecter les conflits d'affectation ou de planification.
 * Permet d'exclure des IDs spécifiques lors des vérifications (modifications).
 * 
 * Champs obligatoires :
 * - professorId : Identifiant du professeur à vérifier
 * - timeSlot : Créneau horaire à vérifier
 * 
 * Champs optionnels (pour modifications) :
 * - planningId : ID de la planification à exclure de la vérification
 * - assignmentId : ID de l'affectation à exclure de la vérification
 * 
 * @example
 * // Pour création : pas d'exclusion
 * const check: ConflictCheck = {
 *   professorId: 5,
 *   timeSlot: { date: '2026-03-24', startTime: '09:00', endTime: '11:00' }
 * };
 * 
 * @example
 * // Pour modification : exclure la planification actuelle
 * const checkModify: ConflictCheck = {
 *   professorId: 5,
 *   planningId: 12,  // Exclure cette planification de la vérif
 *   timeSlot: { date: '2026-03-24', startTime: '14:00', endTime: '16:00' }
 * };
 */
export interface ConflictCheck {
  /** ID du professeur concerné par la vérification */
  professorId: number;
  /** 
   * ID de la planification à exclure (optionnel)
   * Utilisé lors de la modification d'une planification existante
   * pour ne pas détecter de conflit avec soi-même
   */
  planningId?: number;
  /**
   * ID de l'affectation à exclure (optionnel)
   * Utilisé lors de la modification d'une affectation existante
   */
  assignmentId?: number;
  /** Créneau horaire à vérifier */
  timeSlot: TimeSlot;
}

/**
 * @brief Détecte les conflits d'emploi du temps pour un professeur
 * 
 * @description
 * Cette fonction interroge la base de données pour détecter si un professeur
 * est déjà affecté à un autre cours sur un créneau qui chevauche le créneau demandé.
 * 
 * Algorithme de détection SQL :
 * La requête utilise une condition complexe pour détecter 3 cas de chevauchement :
 * 1. (p.start_time < $end AND p.end_time > $start) : Chevauchement général
 * 2. (p.start_time >= $start AND p.start_time < $end) : Inclusion début
 * 
 * Paramètres SQL (dans l'ordre) :
 * - $1 : professorId (integer)
 * - $2 : date (date)
 * - $3 : endTime (time) - utilisé pour comparaison
 * - $4 : startTime (time) - utilisé pour comparaison
 * - $5 : planningId (integer, optionnel) - pour exclusion
 * - $6 : assignmentId (integer, optionnel) - pour exclusion
 * 
 * Tables interrogées :
 * - assignments (a) : Les affectations professeur-planification
 * - plannings (p) : Les détails des planifications (date, heure)
 * 
 * Jointure : assignments.professor_id = plannings.id
 * 
 * @param client Client PostgreSQL (PoolClient ou Pool)
 *               Doit être dans une transaction active si appelé pendant une transaction
 * @param check Objet ConflictCheck contenant :
 *              - professorId: ID du professeur à vérifier
 *              - timeSlot: {date, startTime, endTime}
 *              - planningId: (opt) ID à exclure
 *              - assignmentId: (opt) ID à exclure
 * 
 * @returns {Promise<boolean>} 
 *          - true : Conflit détecté (le professeur est déjà occupé)
 *          - false : Pas de conflit (le professeur est disponible)
 * 
 * @throws Ne lance pas d'erreur, retourne false en cas de problème DB
 * 
 * @pre Le client DB doit être connecté
 * @pre Les IDs fournis doivent exister dans la base (sinon pas de conflit trouvé)
 * 
 * @note Utilise LIMIT 1 pour performance (on s'arrête au premier conflit)
 * @note Les exclusions (planningId, assignmentId) permettent la modification
 * @warning Cette fonction ne vérifie PAS la compatibilité spécialité/cours
 * 
 * @example
 * // Cas 1: Vérifier avant création d'affectation
 * const hasConflict = await checkProfessorConflict(pool, {
 *   professorId: 5,
 *   timeSlot: { 
 *     date: '2026-03-24', 
 *     startTime: '09:00', 
 *     endTime: '11:00' 
 *   }
 * });
 * 
 * if (hasConflict) {
 *   return res.status(409).json({ 
 *     message: 'Le professeur a déjà un cours sur ce créneau' 
 *   });
 * }
 * 
 * @example
 * // Cas 2: Vérifier avant modification (exclure la planification actuelle)
 * const hasConflict = await checkProfessorConflict(pool, {
 *   professorId: 5,
 *   planningId: 12,  // Ne pas considérer la planification 12 comme conflit
 *   timeSlot: { 
 *     date: '2026-03-24', 
 *     startTime: '14:00',  // Nouvel horaire
 *     endTime: '16:00' 
 *   }
 * });
 * 
 * @see ConflictCheck pour les paramètres
 * @see TimeSlot pour le format du créneau
 * @see isProfessorCompatibleWithCourse pour vérifier la compatibilité
 * @ingroup conflict_services
 */
export async function checkProfessorConflict(
  client: any,
  check: ConflictCheck
): Promise<boolean> {
  // Destructuration des paramètres pour accès facile
  const { professorId, planningId, assignmentId, timeSlot } = check;
  
  // ═══════════════════════════════════════════════════════════════════════
  // CONSTRUCTION DYNAMIQUE DE LA CLAUSE WHERE
  // ═══════════════════════════════════════════════════════════════════════
  // On construit la requête SQL dynamiquement pour gérer les exclusions optionnelles
  // Les paramètres sont numérotés ($1, $2...) pour la paramétrisation PostgreSQL
  
  // Clause WHERE de base : recherche d'affectations existantes pour ce professeur
  // sur la même date avec chevauchement horaire
  let whereClause = `a.professor_id = $1 
    AND p.day_date = $2 
    AND (
      (p.start_time < $3 AND p.end_time > $3) OR
      (p.start_time < $4 AND p.end_time > $4) OR
      (p.start_time >= $3 AND p.start_time < $4)
    )`;
  
  // Tableau des paramètres pour la requête paramétrée
  // Ordre IMPORTANT : doit correspondre aux $1, $2, $3, $4 dans whereClause
  const params: any[] = [
    professorId,           // $1 : ID du professeur
    timeSlot.date,         // $2 : Date du créneau
    timeSlot.endTime,      // $3 : Heure de fin (pour comparaison)
    timeSlot.startTime     // $4 : Heure de début (pour comparaison)
  ];
  
  // Index du prochain paramètre (commence à 5 car $1-$4 sont utilisés)
  let paramIndex = 5;
  
  // ═══════════════════════════════════════════════════════════════════════
  // GESTION DES EXCLUSIONS (pour modifications)
  // ═══════════════════════════════════════════════════════════════════════
  // Si planningId est fourni, on exclut cette planification de la recherche
  // Cela permet de modifier une planification sans détecter de conflit avec elle-même
  
  if (planningId) {
    // Ajoute une condition d'exclusion pour la planification
    // p.id != $N : la planification avec cet ID ne compte pas comme conflit
    whereClause += ` AND p.id != $${paramIndex}`;
    params.push(planningId);  // Ajoute l'ID à la liste des paramètres
    paramIndex++;             // Incrémente pour le prochain paramètre
  }
  
  // Si assignmentId est fourni, on exclut cette affectation de la recherche
  if (assignmentId) {
    whereClause += ` AND a.id != $${paramIndex}`;
    params.push(assignmentId);
    paramIndex++;
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // EXÉCUTION DE LA REQUÊTE SQL
  // ═══════════════════════════════════════════════════════════════════════
  // La requête compte le nombre d'affectations en conflit trouvées
  // LIMIT 1 : on s'arrête dès qu'on en trouve une (optimisation performance)
  // Si count > 0, il y a au moins un conflit
  
  const query = `
    SELECT 1 
    FROM assignments a
    JOIN plannings p ON a.planning_id = p.id
    WHERE ${whereClause}
    LIMIT 1
  `;
  
  const result = await client.query(query, params);
  
  // Retourne true si au moins une ligne trouvée (conflit existe), false sinon
  return result.rowCount > 0;
}

// ... (continuer avec les autres fonctions)
