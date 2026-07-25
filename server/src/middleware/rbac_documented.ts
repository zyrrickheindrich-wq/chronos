/**
 * @file rbac.ts
 * @brief Middleware de contrôle d'accès basé sur les rôles (RBAC)
 * 
 * @description
 * Ce module implémente le Role-Based Access Control (RBAC) pour restreindre
 * l'accès aux routes Express selon le rôle de l'utilisateur authentifié.
 * 
 * Architecture de sécurité :
 * - Ce middleware DOIT être utilisé APRÈS requireAuth (qui définit req.user)
 * - Il vérifie que req.user.role est inclus dans la liste des rôles autorisés
 * - Les rôles sont comparés en minuscules pour éviter les problèmes de casse
 * 
 * Flux d'exécution d'une requête protégée :
 * 1. Client envoie requête avec JWT
 * 2. requireAuth vérifie le JWT et définit req.user
 * 3. requireRole vérifie que le rôle est autorisé
 * 4. Si autorisé → next() vers le contrôleur
 * 5. Si refusé → 403 Forbidden
 * 
 * @module middleware/rbac
 * @defgroup rbac_functions Fonctions RBAC
 * @ingroup rbac_functions
 * @{
 */

// Import des types Express pour le typage fort des middlewares
import type { NextFunction, Request, Response } from 'express';
// Import du type AuthRole défini dans auth.ts pour cohérence des rôles
import type { AuthRole } from './auth.js';

/**
 * @brief Crée un middleware de vérification de rôle
 * 
 * @description
 * Factory function qui crée un middleware Express personnalisé pour vérifier
 * les permissions basées sur les rôles. Retourne une fonction middleware
 * qui sera exécutée pour chaque requête sur la route protégée.
 * 
 * Algorithme de vérification :
 * 1. Récupération du rôle depuis req.user (défini par requireAuth)
 * 2. Vérification existence du rôle (si absent → 401 Unauthorized)
 * 3. Normalisation du rôle utilisateur en minuscules
 * 4. Normalisation de la liste des rôles autorisés en minuscules
 * 5. Vérification inclusion du rôle dans la liste autorisée
 * 6. Si inclus → next() pour continuer vers le handler
 * 7. Si exclu → 403 Forbidden
 * 
 * Gestion de la casse :
 * - 'ADMIN', 'admin', 'Admin' sont tous considérés comme 'admin'
 * - Cela évite les erreurs de configuration dues à la casse
 * 
 * @param {AuthRole[]} roles - Tableau des rôles autorisés pour cette route
 *                             Exemple: ['admin'] ou ['admin', 'ra']
 * 
 * @returns {Function} Middleware Express configuré avec les rôles autorisés
 *                     Cette fonction prend (req, res, next) en paramètres
 * 
 * @throws Aucune exception levée - Tous les cas d'erreur retournent une réponse HTTP
 * 
 * @pre requireAuth DOIT être exécuté avant ce middleware
 * @pre req.user doit être défini avec une propriété 'role'
 * @post Si succès: next() appelé, contrôle passé au prochain middleware
 * @post Si échec: res.status(401) ou res.status(403) envoyé
 * 
 * @note Ce middleware est une Higher-Order Function (retourne une fonction)
 * @warning Ne jamais utiliser sans requireAuth avant, sinon req.user sera undefined
 * 
 * @error 401 Unauthorized - Si req.user ou req.user.role est absent
 *         { message: 'Unauthorized' }
 * 
 * @error 403 Forbidden - Si le rôle de l'utilisateur n'est pas dans la liste autorisée
 *         { message: 'Forbidden' }
 * 
 * @example
 * // Cas 1: Route accessible uniquement aux administrateurs
 * // Utilisation dans un fichier de routes (ex: users.ts)
 * import { requireAuth } from '../middleware/auth.js';
 * import { requireRole } from '../middleware/rbac.js';
 * 
 * // Seuls les admins peuvent supprimer des utilisateurs
 * router.delete(
 *   '/users/:id',           // Route
 *   requireAuth,            // Étape 1: Vérifier l'authentification
 *   requireRole(['admin']), // Étape 2: Vérifier le rôle admin
 *   deleteUserHandler       // Étape 3: Exécuter le handler si autorisé
 * );
 * 
 * @example
 * // Cas 2: Route accessible aux admins ET aux Responsables d'Admission (RA)
 * // Gestion des plannings accessible aux deux rôles
 * router.get(
 *   '/plannings',
 *   requireAuth,
 *   requireRole(['admin', 'ra']), // Plusieurs rôles autorisés
 *   getPlanningsHandler
 * );
 * 
 * @example
 * // Cas 3: Chaîne de middlewares avec gestion d'erreurs
 * router.post(
 *   '/courses',
 *   requireAuth,                                    // Vérifie JWT
 *   requireRole(['admin', 'ra']),                  // Vérifie le rôle
 *   validateCourseData,                            // Valide les données
 *   createCourseHandler                            // Crée le cours
 * );
 * 
 * @see requireAuth - Middleware préalable obligatoire
 * @see AuthRole - Type des rôles autorisés ('admin' | 'ra')
 * @ingroup rbac_functions
 */
export function requireRole(roles: AuthRole[]) {
  // Retourne le middleware Express configuré avec les rôles autorisés
  // Cette fonction sera appelée par Express pour chaque requête sur la route
  return (req: Request, res: Response, next: NextFunction) => {
    
    // ═══════════════════════════════════════════════════════════════════════
    // ÉTAPE 1: Récupération et vérification du rôle de l'utilisateur
    // ═══════════════════════════════════════════════════════════════════════
    // Le rôle est défini dans req.user par le middleware requireAuth
    // Si req.user ou req.user.role est absent, l'utilisateur n'est pas authentifié
    
    const role = req.user?.role;  // Accès optionnel avec ?. pour éviter les erreurs
    
    // Vérification existence du rôle
    // Si role est undefined, null, ou string vide → utilisateur non authentifié
    if (!role) {
      // Retourne 401 Unauthorized (standard HTTP pour authentification manquante)
      // On ne continue pas vers next() car l'accès est refusé
      return res.status(401).json({ 
        message: 'Unauthorized'  // Message générique pour sécurité (ne pas révéler trop d'infos)
      });
    }
    
    // ═══════════════════════════════════════════════════════════════════════
    // ÉTAPE 2: Normalisation des rôles en minuscules
    // ═══════════════════════════════════════════════════════════════════════
    // Cette étape garantit que 'ADMIN', 'Admin', et 'admin' sont équivalents
    // Évite les erreurs dues à des incohérences de casse dans la base de données
    
    // Conversion du rôle utilisateur en string puis minuscules
    // String() pour gérer les cas où role pourrait être un nombre ou autre
    const userRole = String(role).toLowerCase();
    
    // Conversion de tous les rôles autorisés en minuscules
    // Création d'un nouveau tableau avec map pour ne pas modifier l'original
    const allowedRoles = roles.map((r) => String(r).toLowerCase());
    
    // ═══════════════════════════════════════════════════════════════════════
    // ÉTAPE 3: Vérification de l'autorisation
    // ═══════════════════════════════════════════════════════════════════════
    // On vérifie si le rôle de l'utilisateur est dans la liste des rôles autorisés
    
    // Array.includes() retourne true si userRole est trouvé dans allowedRoles
    const isAuthorized = allowedRoles.includes(userRole);
    
    if (!isAuthorized) {
      // Le rôle existe mais n'est pas autorisé pour cette route
      // Retourne 403 Forbidden (standard HTTP pour permissions insuffisantes)
      // Différence avec 401: ici l'utilisateur est authentifié mais pas autorisé
      return res.status(403).json({ 
        message: 'Forbidden'  // Message générique de refus d'accès
      });
    }
    
    // ═══════════════════════════════════════════════════════════════════════
    // ÉTAPE 4: Autorisation accordée - Passage au middleware suivant
    // ═══════════════════════════════════════════════════════════════════════
    // L'utilisateur a un rôle valide et autorisé, on passe au prochain middleware
    // next() appelle le prochain handler dans la chaîne Express
    
    return next();  // Continuer vers le contrôleur de la route
  };
}

/** @} */
