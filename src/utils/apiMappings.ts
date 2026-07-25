/**
 * @file apiMappings.ts
 * @description Utilitaires de transformation et validation des données API
 * 
 * Ce module centralise tous les mappings entre les formats API (backend)
 * et les formats Frontend pour garantir la cohérence des données.
 * 
 * Fonctionnalités :
 * - Mapping des statuts de planification
 * - Mapping des types de salle et rôles utilisateur
 * - Conversion snake_case ↔ camelCase
 * - Validation des formats (email, date, heure)
 * - Création de réponses standardisées
 * 
 * @module utils/apiMappings
 */

/**
 * Interface générique pour les réponses API
 * @template T - Type des données retournées
 */
export interface ApiResponse<T = any> {
  data?: T;
  message?: string;
  error?: string;
}

/**
 * Convertit un statut de planification du format API vers le format Frontend
 * 
 * Mappings :
 * - 'PLANNED' | 'planned' → 'planned'
 * - 'CANCELLED' | 'cancelled' → 'cancelled'
 * - 'TO_FIX' | 'needs_correction' → 'needs_correction'
 * 
 * @param status - Statut au format API (insensible à la casse)
 * @returns Statut normalisé pour le frontend
 * @example
 * mapApiStatusToFrontend('PLANNED') // returns 'planned'
 * mapApiStatusToFrontend('to_fix') // returns 'needs_correction'
 */
export const mapApiStatusToFrontend = (status: string): 'planned' | 'cancelled' | 'needs_correction' => {
  const normalized = status.trim().toLowerCase();
  switch (normalized) {
    case 'planned':
      return 'planned';
    case 'cancelled':
      return 'cancelled';
    case 'needs_correction':
    case 'to_fix':
      return 'needs_correction';
    default:
      return 'planned';
  }
};

/**
 * Convertit un statut de planification du format Frontend vers le format API
 * 
 * Mappings :
 * - 'planned' → 'PLANNED'
 * - 'cancelled' → 'CANCELLED'
 * - 'needs_correction' → 'TO_FIX'
 * 
 * @param status - Statut au format frontend
 * @returns Statut au format API (uppercase)
 * @example
 * mapFrontendStatusToApi('planned') // returns 'PLANNED'
 */
export const mapFrontendStatusToApi = (status: 'planned' | 'cancelled' | 'needs_correction'): string => {
  switch (status) {
    case 'planned': return 'PLANNED';
    case 'cancelled': return 'CANCELLED';
    case 'needs_correction': return 'TO_FIX';
  }
};

/**
 * Normalise un type de salle
 * 
 * @param type - Type de salle (insensible à la casse)
 * @returns 'classe' ou 'labo'
 * @example
 * mapRoomType('LABO') // returns 'labo'
 * mapRoomType('Classe') // returns 'classe'
 */
export const mapRoomType = (type: string): 'classe' | 'labo' => {
  const normalized = type.trim().toLowerCase();
  return normalized === 'labo' ? 'labo' : 'classe';
};

/**
 * Normalise un rôle utilisateur
 * 
 * @param role - Rôle utilisateur (insensible à la casse)
 * @returns 'admin' ou 'ra' (responsable administratif)
 * @example
 * mapUserRole('ADMIN') // returns 'admin'
 * mapUserRole('Ra') // returns 'ra'
 */
export const mapUserRole = (role: string): 'admin' | 'ra' => {
  const normalized = role.trim().toLowerCase();
  return normalized === 'admin' ? 'admin' : 'ra';
};

/**
 * Convertit une chaîne snake_case en camelCase
 * 
 * @param str - Chaîne en snake_case
 * @returns Chaîne en camelCase
 * @example
 * snakeToCamel('first_name') // returns 'firstName'
 * snakeToCamel('created_at') // returns 'createdAt'
 */
export const snakeToCamel = (str: string): string => {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
};

/**
 * Convertit une chaîne camelCase en snake_case
 * 
 * @param str - Chaîne en camelCase
 * @returns Chaîne en snake_case
 * @example
 * camelToSnake('firstName') // returns 'first_name'
 * camelToSnake('createdAt') // returns 'created_at'
 */
export const camelToSnake = (str: string): string => {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
};

/**
 * Crée une réponse de succès standardisée
 * 
 * @template T - Type des données
 * @param data - Données à retourner
 * @param message - Message optionnel de succès
 * @returns Objet de réponse standardisé
 * @example
 * createSuccessResponse({ id: 1 }, 'Créé avec succès')
 */
export const createSuccessResponse = <T>(data: T, message?: string) => ({
  success: true,
  data,
  message: message || 'Opération réussie',
});

/**
 * Crée une réponse d'erreur standardisée
 * 
 * @param message - Message d'erreur
 * @param code - Code d'erreur optionnel
 * @returns Objet d'erreur standardisé
 * @example
 * createErrorResponse('Ressource introuvable', 'NOT_FOUND')
 */
export const createErrorResponse = (message: string, code?: string) => ({
  success: false,
  error: message,
  code: code || 'UNKNOWN_ERROR',
});

/**
 * Valide un format d'email
 * 
 * @param email - Adresse email à valider
 * @returns true si l'email est valide
 * @example
 * validateEmail('user@example.com') // returns true
 * validateEmail('invalid-email') // returns false
 */
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  return emailRegex.test(email);
};

/**
 * Valide un format d'heure (HH:MM)
 * 
 * @param time - Heure au format HH:MM (24h)
 * @returns true si l'heure est valide
 * @example
 * validateTime('14:30') // returns true
 * validateTime('25:00') // returns false
 */
export const validateTime = (time: string): boolean => {
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(time);
};

/**
 * Valide un format de date (YYYY-MM-DD)
 * 
 * @param date - Date au format ISO (YYYY-MM-DD)
 * @returns true si la date est valide
 * @example
 * validateDate('2024-03-24') // returns true
 * validateDate('2024-13-45') // returns false
 */
export const validateDate = (date: string): boolean => {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) return false;
  const d = new Date(date);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
};
