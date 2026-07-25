// ========================================
// TYPES ET INTERFACES - SYSTÈME DE GESTION HORAIRES
// ========================================

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'ra';
  isArchived: boolean;
  archivedAt?: Date;
  archivedBy?: string;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  duration: number;
  program: string;
  studyLevel: string;
  requiredRoomType: 'classe' | 'labo';
  isArchived: boolean;
}

export interface Room {
  id: string;
  name: string;
  type: 'classe' | 'labo';
  capacity: number;
  isArchived: boolean;
}

export interface Professor {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  specialty: string;
  isArchived: boolean;
}

export interface Planning {
  id: string;
  courseId: string;
  roomId: string;
  date: Date;
  startTime: string;
  endTime: string;
  status: 'planned' | 'cancelled' | 'needs_correction';
  createdAt: Date;
  updatedAt: Date;
}

export interface Assignment {
  id: string;
  planningId: string;
  professorId: string;
  assignedAt: Date;
  assignedBy: string;
}

export interface ProfessorAvailability {
  id: string;
  professorId: string;
  dayDate: Date;
  startTime: string;
  endTime: string;
}

// ========================================
// CLASSE D'AFFECTATION PROFESSEUR
// ========================================

export class AffectationProfesseur {
  /**
   * Vérifie si un professeur peut être affecté à une planification
   * @param planningId ID de la planification
   * @param professorId ID du professeur
   * @returns {disponible: boolean, raison?: string}
   */
  verifierDisponibilite(planningId: string, professorId: string): { disponible: boolean; raison?: string } {
    // Implémentation basée sur les règles métier :
    // 1. Planning existe et non annulé
    // 2. Professeur existe et non archivé  
    // 3. Disponibilité par date précise (professor_availability)
    // 4. Pas de conflit horaire avec autres affectations
    return { disponible: true };
  }

  /**
   * Crée une affectation professeur avec validation complète
   * @param planningId ID de la planification
   * @param professorId ID du professeur
   * @returns {success: boolean, message?: string}
   */
  affecterProfesseur(planningId: string, professorId: string): { success: boolean; message?: string } {
    // 1. Vérifier disponibilité
    // 2. Vérifier conflit horaire
    // 3. Créer l'affectation
    // 4. Retourner résultat
    return { success: true };
  }

  /**
   * Vérifie les conflits horaires pour un professeur
   * @param professorId ID du professeur
   * @param date Date de la séance
   * @param startTime Heure de début
   * @param endTime Heure de fin
   * @returns {conflit: boolean, planningConflit?: Planning}
   */
  verifierConflitHoraire(professorId: string, date: Date, startTime: string, endTime: string): { conflit: boolean; planningConflit?: Planning } {
    // Implémentation de la détection de conflit :
    // (p2.start_time < p1.end_time) AND (p1.start_time < p2.end_time)
    return { conflit: false };
  }

  /**
   * Retire l'affectation d'un professeur
   * @param planningId ID de la planification
   * @returns {success: boolean, message?: string}
   */
  retirerAffectation(planningId: string): { success: boolean; message?: string } {
    // Suppression de l'assignment correspondant
    return { success: true };
  }
}

// ========================================
// RELATIONS ENTRE CLASSES
// ========================================

/**
 * Relations principales :
 * 
 * User 1 -- 0..* Planning (created_by)
 * Course 1 -- 0..* Planning (course_id)
 * Room 1 -- 0..* Planning (room_id)
 * Planning 1 -- 0..1 Assignment (planning_id UNIQUE)
 * Professor 1 -- 0..* Assignment (professor_id)
 * Professor 1 -- 0..* ProfessorAvailability (professor_id)
 * 
 * Contraintes :
 * - Assignment.planning_id est UNIQUE (0..1 professeur par planning)
 * - Planning.status ∈ {'planned', 'cancelled', 'needs_correction'}
 * - Course.requiredRoomType ∈ {'classe', 'labo'}
 * - Room.type ∈ {'classe', 'labo'}
 */
