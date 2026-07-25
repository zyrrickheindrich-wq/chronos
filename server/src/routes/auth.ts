/**
 * @file auth.ts
 * @description Route d'authentification - Gère la connexion des utilisateurs et la validation des tokens JWT
 * 
 * Fonctionnalités principales :
 * - POST /api/auth/login : Authentification des utilisateurs avec email/mot de passe
 * - GET /api/auth/me : Récupération des informations de l'utilisateur connecté
 * 
 * Sécurité :
 * - Validation des entrées avec Zod
 * - Hashage des mots de passe avec bcryptjs
 * - Génération de tokens JWT avec rôle inclus
 * - Protection contre les tentatives d'intrusion
 * 
 * Rôles supportés :
 * - admin : Gestion complète des utilisateurs et du système
 * - ra : Responsable administratif (gestion des plannings, cours, salles, professeurs)
 * 
 * @module auth
 * @defgroup auth_routes Routes d'authentification
 * @ingroup auth_routes
 * @{
 * @requires express
 * @requires bcryptjs
 * @requires zod
 * @requires ../db.js
 * @requires ../middleware/auth.js
 */

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../db.js';
import { signToken } from '../middleware/auth.js';
import { requireAuth } from '../middleware/auth.js';

/**
 * Router Express pour les endpoints d'authentification
 * @type {Router}
 */
export const authRouter = Router();

/**
 * Limite les tentatives de connexion par IP pour freiner le brute-force / credential
 * stuffing sur /auth/login (aucune protection n'existait auparavant).
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Trop de tentatives de connexion. Réessayez plus tard.' },
});

/**
 * Schéma de validation Zod pour la connexion utilisateur
 * Valide les données envoyées lors de la tentative de connexion
 * 
 * @type {z.ZodObject}
 * 
 * Contraintes :
 * - email : Format email valide (ex: user@example.com)
 * - password : Chaîne non vide (minimum 1 caractère)
 */
const LoginSchema = z.object({
  email: z.string().email(),      // Email au format valide
  password: z.string().min(1),    // Mot de passe non vide
});

/**
 * @brief Authentifie un utilisateur et génère un token JWT
 * 
 * @description
 * Endpoint public pour la connexion des utilisateurs. Vérifie les credentials
 * et retourne un token JWT à utiliser pour les requêtes suivantes.
 * 
 * Processus d'authentification en 7 étapes :
 * 1. Validation du payload Zod (email + password)
 * 2. Recherche de l'utilisateur par email dans la DB
 * 3. Vérification que l'utilisateur n'est pas archivé
 * 4. Comparaison bcrypt du mot de passe avec le hash stocké
 * 5. Normalisation du rôle (ADMIN → admin, RA → ra)
 * 6. Génération du token JWT avec payload {id, role}
 * 7. Retour du token + informations utilisateur
 * 
 * @route POST /api/auth/login
 * @access Public (pas d'authentification requise)
 * 
 * @param {LoginRequest} req.body - Credentials de connexion
 * @param {string} req.body.email - Email valide de l'utilisateur
 * @param {string} req.body.password - Mot de passe en clair
 * 
 * @returns {LoginResponse} 200 - Token JWT + informations utilisateur
 * @returns {ErrorResponse} 400 - Payload invalide (email malformé ou password vide)
 * @returns {ErrorResponse} 401 - Identifiants invalides (email introuvable ou mauvais password)
 * @returns {ErrorResponse} 500 - Erreur serveur (DB indisponible)
 * 
 * @example
 * // REQUÊTE CURL
 * curl -X POST http://localhost:3001/api/auth/login \
 *   -H "Content-Type: application/json" \
 *   -d '{"email":"admin@lacite.ca","password":"admin123"}'
 * 
 * @example
 * // RÉPONSE 200 OK - Connexion réussie
 * {
 *   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
 *   "user": {
 *     "id": 1,
 *     "email": "admin@lacite.ca",
 *     "role": "admin",
 *     "createdAt": "2026-01-15T10:30:00Z"
 *   }
 * }
 * 
 * @example
 * // RÉPONSE 401 Unauthorized - Mauvais password
 * {
 *   "message": "Identifiants invalides."
 * }
 * 
 * @example
 * // RÉPONSE 400 Bad Request - Email manquant
 * {
 *   "message": "Payload invalide."
 * }
 * 
 * @example
 * // UTILISATION DU TOKEN DANS LES REQUÊTES SUIVANTES
 * curl http://localhost:3001/api/plannings \
 *   -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
 * 
 * @security Les mots de passe sont hashés avec bcrypt (coût 10)
 * @security Le token JWT expire après 24h (configurable via JWT_EXPIRES_IN)
 * @security Les utilisateurs archivés ne peuvent pas se connecter
 * 
 * @see signToken
 * @see LoginRequest
 * @see LoginResponse
 * @ingroup auth_routes
 */
authRouter.post('/auth/login', loginLimiter, async (req, res) => {
  // ÉTAPE 1 : Validation du payload avec Zod
  const parsed = LoginSchema.safeParse(req.body);
  // Si la validation échoue, retourner une erreur 400
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  // Extraction des credentials validés
  const { email, password } = parsed.data;

  // ÉTAPE 2 : Recherche de l'utilisateur dans la base de données
  // Requête SQL pour récupérer l'utilisateur par email
  // Filtre is_archived = false pour exclure les utilisateurs archivés
  const { rows } = await pool.query(
    'select id, email, role, password_hash from users where email = $1 AND is_archived = false', 
    [email]
  );

  // Extraction du premier résultat (email est unique)
  const u = rows[0];
  // SÉCURITÉ : Si aucun utilisateur trouvé, retourner un message générique
  // Ne pas révéler si l'email existe ou non (protection contre l'énumération)
  if (!u) return res.status(401).json({ message: 'Identifiants invalides.' });

  // ÉTAPE 3 : Vérification du mot de passe
  // Utilisation de bcrypt.compare pour comparer le mot de passe en clair avec le hash
  // bcrypt gère automatiquement le salt stocké dans le hash
  const ok = await bcrypt.compare(password, u.password_hash);
  // SÉCURITÉ : Si le mot de passe ne correspond pas, retourner le même message générique
  // Ne pas révéler si l'email ou le mot de passe est incorrect (protection contre les attaques)
  if (!ok) return res.status(401).json({ message: 'Identifiants invalides.' });

  // ÉTAPE 4 : Normalisation du rôle utilisateur
  // Conversion en minuscules et validation : seuls 'admin' et 'ra' sont acceptés
  // Par défaut, tout rôle non-admin devient 'ra'
  const role = String(u.role || '').toLowerCase() === 'admin' ? 'admin' : 'ra';
  
  // ÉTAPE 5 : Génération du token JWT
  // Le token contient le payload {id, role} et est signé avec la clé secrète
  // Utilise la fonction signToken du middleware auth
  const token = signToken({ id: u.id, role });
  
  // ÉTAPE 6 : Retour de la réponse de succès
  // Retourne le token JWT et les informations utilisateur (sans le password_hash)
  return res.json({ 
    token,                          // Token JWT pour les requêtes authentifiées
    user: {                         // Informations utilisateur
      id: u.id,                     // ID de l'utilisateur
      email: u.email,               // Email de l'utilisateur
      role                          // Rôle normalisé (admin ou ra)
    } 
  });
});

/**
 * @brief Récupère les informations de l'utilisateur connecté
 * 
 * @description
 * Endpoint qui retourne les informations de l'utilisateur authentifié
 * en décodant le token JWT présent dans le header Authorization.
 * Utilisé par le frontend pour vérifier la session et afficher le profil.
 * 
 * Processus en 6 étapes :
 * 1. Vérification du token JWT via middleware requireAuth
 * 2. Extraction de l'ID utilisateur depuis le token décodé (req.user.id)
 * 3. Requête SQL pour récupérer les informations complètes
 * 4. Vérification que l'utilisateur existe et n'est pas archivé
 * 5. Normalisation du rôle (ADMIN → admin, RA → ra)
 * 6. Retour des informations utilisateur
 * 
 * @route GET /api/auth/me
 * @access Authentifié (admin ou ra requis)
 * 
 * @returns {Object} 200 - Informations complètes de l'utilisateur
 * @returns {ErrorResponse} 401 - Token invalide, manquant ou expiré
 * @returns {ErrorResponse} 404 - Utilisateur introuvable ou archivé
 * @returns {ErrorResponse} 500 - Erreur serveur (DB indisponible)
 * 
 * @example
 * // REQUÊTE CURL
 * curl http://localhost:3001/api/auth/me \
 *   -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
 * 
 * @example
 * // RÉPONSE 200 OK - Utilisateur récupéré
 * {
 *   "id": 1,
 *   "email": "admin@lacite.ca",
 *   "role": "admin",
 *   "createdAt": "2026-01-15T10:30:00.000Z"
 * }
 * 
 * @example
 * // RÉPONSE 401 Unauthorized - Token manquant
 * {
 *   "message": "Unauthorized"
 * }
 * 
 * @example
 * // RÉPONSE 401 Unauthorized - Token expiré
 * {
 *   "message": "Invalid token"
 * }
 * 
 * @example
 * // UTILISATION DANS LE FRONTEND (React)
 * async function getCurrentUser() {
 *   const token = localStorage.getItem('token');
 *   const response = await fetch('/api/auth/me', {
 *     headers: { 'Authorization': `Bearer ${token}` }
 *   });
 *   return response.json();
 * }
 * 
 * @security Requiert token JWT valide (middleware requireAuth)
 * @note req.user est automatiquement peuplé par requireAuth
 * 
 * @see requireAuth
 * @see AuthUser
 * @ingroup auth_routes
 */
authRouter.get('/auth/me', requireAuth, async (req, res) => {
  // ÉTAPE 1 : Extraction de l'ID utilisateur depuis le token JWT
  // req.user est injecté par le middleware requireAuth après validation du token
  const userId = req.user?.id;
  // Si pas d'ID (token invalide ou manquant), retourner 401
  if (!userId) return res.status(401).json({ message: 'Non autorisé.' });

  // ÉTAPE 2 : Recherche de l'utilisateur dans la base de données
  // Requête SQL pour récupérer les informations de l'utilisateur par ID
  // Filtre is_archived = false pour exclure les utilisateurs archivés
  const r = await pool.query(
    'select id, email, role, created_at from users where id = $1 AND is_archived = false', 
    [userId]
  );
  // Si l'utilisateur n'existe pas ou est archivé, retourner 404
  if (r.rowCount === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' });

  // ÉTAPE 3 : Extraction des données utilisateur avec typage strict
  const u = r.rows[0] as { id: number; email: string; role: string; created_at: string };
  
  // ÉTAPE 4 : Normalisation du rôle utilisateur
  // Même logique que pour /login : seuls 'admin' et 'ra' sont acceptés
  const role = String(u.role || '').toLowerCase() === 'admin' ? 'admin' : 'ra';

  // ÉTAPE 5 : Retour des informations utilisateur
  // Retourne les données de l'utilisateur connecté (sans le password_hash)
  return res.json({ 
    id: u.id,                // ID de l'utilisateur
    email: u.email,          // Email de l'utilisateur
    role,                    // Rôle normalisé (admin ou ra)
    createdAt: u.created_at  // Date de création du compte
  });
});

/** @} */
