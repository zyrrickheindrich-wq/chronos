/**
 * @file rbac.ts
 * @brief Middleware de contrôle d'accès basé sur les rôles (RBAC)
 * 
 * Ce module implémente le Role-Based Access Control pour restreindre
 * l'accès aux routes selon le rôle de l'utilisateur.
 * 
 * @module middleware/rbac
 */

import type { NextFunction, Request, Response } from 'express';
import type { AuthRole } from './auth.js';

/**
 * @brief Middleware de vérification de rôle
 * 
 * Crée un middleware qui vérifie si l'utilisateur authentifié possède
 * l'un des rôles autorisés. Doit être utilisé après requireAuth.
 * 
 * @param roles Liste des rôles autorisés à accéder à la route
 * @returns Middleware Express qui vérifie le rôle
 * 
 * @example
 * // Autoriser uniquement les admins
 * router.delete('/users/:id', requireAuth, requireRole(['admin']), deleteUser);
 * 
 * @example
 * // Autoriser admins et RA
 * router.get('/plannings', requireAuth, requireRole(['admin', 'ra']), getPlannings);
 * 
 * @see requireAuth
 */
export function requireRole(roles: AuthRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = req.user?.role;
    if (!role) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    const userRole = String(role).toLowerCase();
    const allowed = roles.map((r) => String(r).toLowerCase());
    if (!allowed.includes(userRole)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    return next();
  };
}
