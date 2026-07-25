/**
 * @file auth.ts
 * @brief Middleware d'authentification JWT
 * 
 * @description
 * Ce middleware gère l'authentification par tokens JWT pour sécuriser les routes API.
 * Il vérifie la validité des tokens et extrait les informations utilisateur.
 * 
 * @defgroup auth_functions Fonctions d'authentification
 * @ingroup auth_functions
 * @{
 */
import jwt from 'jsonwebtoken';
import { env } from '../env.js';
import { pool } from '../db.js';
import type { NextFunction, Request, Response } from 'express';

export type AuthRole = 'admin' | 'ra';

type DbRole = 'ADMIN' | 'RA';

export type AuthUser = {
  id: number;
  role: AuthRole | DbRole;
};

function normalizeRole(role: unknown): AuthRole {
  const r = String(role || '').toLowerCase();
  if (r === 'admin') return 'admin';
  return 'ra';
}

declare global {
  // eslint-disable-next-line no-var
  var __auth_user: AuthUser | undefined;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

/**
 * @brief Génère un token JWT pour un utilisateur
 * 
 * @description
 * Cette fonction crée un token JWT signé contenant l'ID et le rôle de l'utilisateur.
 * Le token est configuré avec une date d'expiration définie dans les variables d'environnement.
 * 
 * @param user Objet utilisateur avec id et role
 * @returns Token JWT signé sous forme de string
 * 
 * @note Le secret et la durée sont configurés dans le fichier .env
 * @warning Ne jamais exposer le JWT_SECRET dans le code client
 * 
 * @example
 * const token = signToken({ id: 1, role: 'admin' });
 * // Retourne: eyJhbGciOiJIUzI1NiIs...
 */
export function signToken(user: AuthUser) {
  const secret: jwt.Secret = env.JWT_SECRET;
  const options: jwt.SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  };
  return jwt.sign(user, secret, options);
}

/**
 * @brief Middleware Express pour vérifier l'authentification
 * 
 * @description
 * Middleware qui vérifie la présence et la validité du token JWT dans le header
 * Authorization (format: "Bearer <token>"). Si valide, ajoute l'utilisateur
 * à l'objet request et continue. Sinon, retourne une erreur 401.
 * 
 * @param req Objet request Express
 * @param res Objet response Express  
 * @param next Fonction next pour passer au middleware suivant
 * @returns void ou réponse JSON avec erreur 401
 * 
 * @throws Retourne 401 si header Authorization manquant
 * @throws Retourne 401 si token invalide ou expiré
 * 
 * @note Le token doit être au format "Bearer <token>" (insensible à la casse)
 * @see signToken
 * 
 * @example
 * app.get('/api/protected', requireAuth, (req, res) => {
 *   // req.user est disponible ici
 *   res.json({ user: req.user });
 * });
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  
  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const token = header.slice('bearer '.length);
  
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET as jwt.Secret) as AuthUser;
    req.user = { ...decoded, role: normalizeRole((decoded as any)?.role) };
    return next();
  } catch (err: any) {
    return res.status(401).json({ message: 'Invalid token' });
  }
}

/** @} */
