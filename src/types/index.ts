/**
 * @file index.ts
 * @description Définitions TypeScript centralisées pour l'application
 * 
 * Ce module contient toutes les interfaces et types utilisés dans l'application.
 * Il garantit la cohérence des types entre les différents composants.
 * 
 * @module types
 */

/**
 * Interface représentant un utilisateur du système
 * @interface User
 */
export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: 'admin' | 'ra';
  createdAt: string;
  isArchived?: boolean;
  archivedAt?: string;
  archivedBy?: string;
}

/**
 * État d'authentification de l'application
 * Utilisé par le contexte AuthContext pour gérer la session utilisateur
 * @interface AuthState
 */
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

/**
 * Identifiants de connexion pour l'authentification
 * @interface LoginCredentials
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Interface représentant un cours académique
 * @interface Course
 */
export interface Course {
  id: string;
  name: string;
  code: string;
  duration: number; // en minutes
  program: string;
  studyLevel: string;
  requiredRoomType: string;
  isArchived: boolean;
  archivedAt?: string;
  archivedBy?: string;
}

/**
 * Interface représentant une salle de classe ou laboratoire
 * @interface Room
 */
export interface Room {
  id: string;
  name: string;
  type: string;
  capacity: number;
  equipment?: string[];
  isArchived?: boolean;
  archivedAt?: string;
  archivedBy?: string;
}

/**
 * Interface représentant un professeur
 * @interface Professor
 */
export interface Professor {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  specialty: string;
  availability: {
    dayOfWeek: number; // 0-6 (dimanche-samedi)
    startTime: string;
    endTime: string;
  }[];
  isArchived: boolean;
  archivedAt?: string;
  archivedBy?: string;
}

/**
 * Interface représentant une planification de cours
 * Cœur du système de gestion d'horaires
 * @interface Planning
 */
export interface Planning {
  id: string;
  courseId: string;
  roomId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'planned' | 'cancelled' | 'needs_correction';
  createdAt: string;
  updatedAt: string;
  // Jointures
  course?: Course;
  room?: Room;
  professorAssignment?: ProfessorAssignment;
}

/**
 * Convertit un statut de planification en libellé français pour l'affichage
 * 
 * @param status - Statut de la planification
 * @returns Libellé en français du statut
 * @example
 * mapPlanningStatusToDisplay('planned') // returns 'Planifié'
 * mapPlanningStatusToDisplay('cancelled') // returns 'Annulé'
 */
export const mapPlanningStatusToDisplay = (status: Planning['status']): string => {
  switch (status) {
    case 'planned':
      return 'Planifié';
    case 'cancelled':
      return 'Annulé';
    case 'needs_correction':
      return 'À corriger';
    default:
      return status;
  }
};

/**
 * Interface représentant l'affectation d'un professeur à une planification
 * Relation 1-1 entre Planning et Professor
 * @interface ProfessorAssignment
 */
export interface ProfessorAssignment {
  id: string;
  planningId: string;
  professorId: string;
  assignedAt: string;
  assignedBy: string;
  // Jointures
  professor?: Professor;
}

/**
 * Interface pour les événements du calendrier FullCalendar
 * Adapte les données Planning au format attendu par FullCalendar
 * @interface CalendarEvent
 */
export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  extendedProps: {
    courseId: string;
    courseCode?: string;
    roomId: string;
    courseName: string;
    courseProgram: string;
    roomName: string;
    professorName?: string;
    assignmentId?: string;
    status: Planning['status'];
  };
}

/**
 * Filtres disponibles pour la vue calendrier
 * @interface CalendarFilters
 */
export interface CalendarFilters {
  roomId?: string;
  professorId?: string;
  program?: string;
}

/**
 * Interface représentant une disponibilité de professeur
 * Permet de définir les créneaux où un professeur est disponible
 * @interface ProfessorAvailability
 */
export interface ProfessorAvailability {
  id: string;
  professorId: string;
  dayDate: string;
  startTime: string;
  endTime: string;
}
