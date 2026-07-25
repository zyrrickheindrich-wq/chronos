// Mapping unifié des statuts entre DB et API/Frontend
/**
 * @file statusMapping.ts
 * @brief Utilitaires de mapping et normalisation des statuts de planification
 * 
 * Ce module fournit des fonctions pour convertir entre les différents
 * formats de statuts utilisés dans l'API et la base de données.
 * 
 * @module utils/statusMapping
 */

/**
 * @brief Statuts de planification supportés
 * @typedef {('planned'|'cancelled'|'needs_correction')} PlanningStatus
 */
export type PlanningStatus = 'planned' | 'cancelled' | 'needs_correction';

/**
 * @brief Normalise un statut de planification
 * 
 * Convertit un statut de n'importe quel format en format standard.
 * Si le statut est invalide, retourne 'planned' par défaut.
 * 
 * @param v Statut à normaliser (peut être undefined, string, etc.)
 * @returns Statut normalisé
 * 
 * @example
 * normalizePlanningStatus('planned'); // retourne 'planned'
 * normalizePlanningStatus('CANCELLED'); // retourne 'cancelled'
 * normalizePlanningStatus(undefined); // retourne 'planned'
 */
export function normalizePlanningStatus(v: unknown): PlanningStatus {
  if (!v) return 'planned';
  const s = String(v).trim().toLowerCase();
  if (s === 'planned') return 'planned';
  if (s === 'cancelled') return 'cancelled';
  if (s === 'needs_correction' || s === 'to_fix') return 'needs_correction';
  return 'planned';
};

/**
 * @brief Convertit un statut base de données en statut API
 * 
 * Transforme les statuts stockés dans la base de données PostgreSQL
 * en format utilisé par l'API frontend.
 * 
 * @param dbStatus Statut provenant de la base de données
 * @returns Statut au format API
 * 
 * @example
 * dbStatusToApiStatus('PLANNED'); // retourne 'planned'
 * dbStatusToApiStatus('CANCELLED'); // retourne 'cancelled'
 */
export function dbStatusToApiStatus(dbStatus: string): PlanningStatus {
  switch (dbStatus.trim().toLowerCase()) {
    case 'planned': return 'planned';
    case 'cancelled': return 'cancelled';
    case 'to_fix': return 'needs_correction';
    default: return 'planned';
  }
};

/**
 * @brief Convertit un statut API en statut base de données
 * 
 * Transforme les statuts reçus de l'API frontend en format
 * utilisé par la base de données PostgreSQL (majuscules).
 * 
 * @param apiStatus Statut provenant de l'API
 * @returns Statut au format base de données (PLANNED, CANCELLED, TO_FIX)
 * 
 * @example
 * apiStatusToDbStatus('planned'); // retourne 'PLANNED'
 * apiStatusToDbStatus('cancelled'); // retourne 'CANCELLED'
 * apiStatusToDbStatus('needs_correction'); // retourne 'TO_FIX'
 */
export const apiStatusToDbStatus = (apiStatus: PlanningStatus): string => {
  switch (apiStatus) {
    case 'planned': return 'PLANNED';
    case 'cancelled': return 'CANCELLED';
    case 'needs_correction': return 'TO_FIX';
    default: return 'PLANNED';
  }
};
