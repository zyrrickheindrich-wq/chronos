/**
 * @file users.ts
 * @description Routes de gestion des utilisateurs - CRUD complet avec archivage (soft delete)
 * 
 * Ce module gère toutes les opérations liées aux utilisateurs du système.
 * Seuls les administrateurs peuvent accéder à ces routes.
 * 
 * Fonctionnalités :
 * - Liste des utilisateurs (incluant archivés)
 * - Création d'utilisateur avec hashage bcrypt
 * - Modification des informations utilisateur
 * - Changement de mot de passe
 * - Archivage (soft delete) avec traçabilité
 * - Désarchivage
 * 
 * Sécurité :
 * - Toutes les routes nécessitent authentification JWT (requireAuth)
 * - Toutes les routes nécessitent le rôle 'admin' (requireRole)
 * - Hashage bcrypt avec salt de 12 rounds
 * - Protection contre l'auto-archivage
 * - Validation stricte avec Zod
 * 
 * Archivage :
 * - Soft delete : is_archived = true
 * - Traçabilité : archived_at (timestamp), archived_by (user_id)
 * - Les utilisateurs archivés ne peuvent pas se connecter
 * - Un utilisateur ne peut pas s'archiver lui-même
 * 
 * Endpoints :
 * - GET /api/users : Liste tous les utilisateurs
 * - POST /api/users : Crée un nouvel utilisateur
 * - PUT /api/users/:id : Modifie un utilisateur
 * - PATCH /api/users/:id/password : Change le mot de passe
 * - PATCH /api/users/:id/archive : Archive un utilisateur
 * - PATCH /api/users/:id/unarchive : Désarchive un utilisateur
 * 
 * @module routes/users
 * @defgroup user_routes Routes d'utilisateurs
 * @ingroup user_routes
 * @{
 * @requires express
 * @requires bcryptjs
 * @requires zod
 * @requires ../db
 * @requires ../middleware/auth
 * @requires ../middleware/rbac
 */

import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

/**
 * Router Express pour les routes utilisateurs
 * Toutes les routes nécessitent authentification et rôle admin
 * @type {express.Router}
 */
export const usersRouter = Router();

/**
 * Convertit une valeur inconnue en entier
 * 
 * Utilisée pour valider les paramètres d'URL (ex: /users/:id)
 * Retourne null si la conversion échoue pour faciliter la validation
 * 
 * @param {unknown} v - Valeur à convertir (généralement req.params.id)
 * @returns {number|null} Entier valide ou null si conversion impossible
 * 
 * @example
 * toInt("123") // retourne 123
 * toInt("abc") // retourne null
 * toInt(123) // retourne 123
 */
function toInt(v: unknown) {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return Number.isInteger(n) ? n : null;
}

/**
 * Route GET /api/users - Récupère la liste de tous les utilisateurs
 * 
 * Retourne tous les utilisateurs du système, incluant les utilisateurs archivés.
 * Les utilisateurs sont triés par date de création décroissante (plus récents en premier).
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'admin' (requireRole)
 * 
 * Champs retournés :
 * - id : Identifiant unique
 * - email : Adresse email
 * - role : Rôle (admin ou ra)
 * - first_name : Prénom
 * - last_name : Nom
 * - created_at : Date de création
 * - is_archived : Statut d'archivage (boolean)
 * - archived_at : Date d'archivage (null si non archivé)
 * - archived_by : ID de l'utilisateur qui a archivé (null si non archivé)
 * 
 * @route GET /api/users
 * @access Admin uniquement
 * @returns {Array<Object>} 200 - Liste des utilisateurs
 * @returns {Object} 500 - Erreur serveur
 */
usersRouter.get('/', requireAuth, requireRole(['admin']), async (_req, res) => {
  try {
    const r = await pool.query(
      `select id,
              email,
              role,
              first_name,
              last_name,
              created_at,
              is_archived,
              archived_at,
              archived_by
       from users
       order by created_at desc`
    );
    return res.json(r.rows);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Schéma de validation Zod pour la création d'utilisateur
 * 
 * Contraintes :
 * - email : Format email valide (validation Zod)
 * - password : Minimum 6 caractères
 * - firstName : 1 à 50 caractères
 * - lastName : 1 à 50 caractères
 * - role : Doit être 'admin' ou 'ra'
 * 
 * @type {z.ZodObject}
 */
const CreateUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  role: z.enum(['admin', 'ra']),
});

/**
 * Route POST /api/users - Crée un nouvel utilisateur
 * 
 * Crée un utilisateur avec hashage sécurisé du mot de passe (bcrypt, 12 rounds).
 * L'email doit être unique dans le système.
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'admin' (requireRole)
 * - Hashage bcrypt avec salt de 12 rounds
 * - Validation stricte du payload avec Zod
 * - Trimming des champs texte pour éviter les espaces parasites
 * 
 * Flux :
 * 1. Validation du payload avec CreateUserSchema
 * 2. Hashage du mot de passe avec bcrypt
 * 3. Insertion en base de données
 * 4. Retour de l'utilisateur créé (sans le hash du mot de passe)
 * 
 * Body attendu :
 * ```json
 * {
 *   "email": "user@example.com",
 *   "password": "motdepasse123",
 *   "firstName": "Jean",
 *   "lastName": "Dupont",
 *   "role": "admin" | "ra"
 * }
 * ```
 * 
 * @route POST /api/users
 * @access Admin uniquement
 * @param {Object} req.body - Données de l'utilisateur à créer
 * @returns {Object} 201 - Utilisateur créé
 * @returns {Object} 400 - Payload invalide
 * @returns {Object} 409 - Email déjà utilisé (contrainte unique)
 * @returns {Object} 500 - Erreur serveur
 */
usersRouter.post('/', requireAuth, requireRole(['admin']), async (req, res) => {
  // ═══════════════════════════════════════════════════════════════════════════
  // ÉTAPE 1 : VALIDATION DU PAYLOAD AVEC ZOD
  // ═══════════════════════════════════════════════════════════════════════════
  // 
  // safeParse() valide le corps de la requête (req.body) contre le schéma CreateUserSchema
  // Contrairement à parse(), safeParse() ne lève pas d'exception en cas d'erreur
  // 
  // Retour de safeParse() :
  // - success: true  → parsed.data contient les données validées et typées
  // - success: false → parsed.error contient les détails des erreurs de validation
  // 
  // Avantages de safeParse() :
  // - Pas d'exception à gérer (pas de try/catch nécessaire)
  // - Permet un contrôle fin de la réponse d'erreur
  // - Type-safe : TypeScript connaît le type de parsed.data
  const parsed = CreateUserSchema.safeParse(req.body);
  
  // Si la validation échoue, retourner immédiatement une erreur 400 Bad Request
  // Le message générique "Payload invalide" ne révèle pas les détails de validation
  // pour des raisons de sécurité (ne pas donner d'indices aux attaquants)
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  // ═══════════════════════════════════════════════════════════════════════════
  // ÉTAPE 2 : EXTRACTION DES DONNÉES VALIDÉES
  // ═══════════════════════════════════════════════════════════════════════════
  // 
  // Destructuration des données validées depuis parsed.data
  // À ce stade, TypeScript garantit que :
  // - email est un string au format email valide
  // - password est un string d'au moins 6 caractères
  // - firstName est un string de 1 à 50 caractères
  // - lastName est un string de 1 à 50 caractères
  // - role est exactement 'admin' ou 'ra' (type literal)
  const { email, password, firstName, lastName, role } = parsed.data;

  try {
    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 3 : HASHAGE SÉCURISÉ DU MOT DE PASSE AVEC BCRYPT
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // bcrypt.hash() effectue les opérations suivantes :
    // 1. Génération d'un salt aléatoire unique (12 rounds = 2^12 = 4096 itérations)
    // 2. Combinaison du salt avec le mot de passe en clair
    // 3. Application de l'algorithme de hashage bcrypt
    // 4. Retour du hash complet incluant le salt (format : $2b$10$...)
    // 
    // Pourquoi bcrypt ?
    // - Résistant aux attaques par force brute (intentionnellement lent)
    // - Salt unique par mot de passe (protection contre les rainbow tables)
    // - Coût ajustable (12 rounds = bon compromis sécurité/performance)
    // - Standard de l'industrie pour le hashage de mots de passe
    // 
    // Le hash résultant fait environ 60 caractères et contient :
    // - L'algorithme utilisé ($2b$)
    // - Le nombre de rounds ($10$)
    // - Le salt (22 caractères)
    // - Le hash du mot de passe (31 caractères)
    // 
    // Exemple de hash : $2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
    const passwordHash = await bcrypt.hash(password, 12);
    
    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 4 : INSERTION EN BASE DE DONNÉES POSTGRESQL
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Requête SQL INSERT avec RETURNING pour récupérer l'utilisateur créé
    // 
    // Paramètres positionnels ($1, $2, etc.) :
    // - Prévient les injections SQL (paramètres échappés automatiquement)
    // - Permet la réutilisation du plan d'exécution par PostgreSQL
    // - Améliore les performances pour les requêtes répétées
    // 
    // Clause RETURNING :
    // - Retourne les données de la ligne insérée en une seule requête
    // - Évite un SELECT supplémentaire après l'INSERT
    // - Garantit la cohérence (retourne exactement ce qui a été inséré)
    // - Inclut les valeurs par défaut (created_at, is_archived, etc.)
    // 
    // Colonnes retournées :
    // - id : Généré automatiquement par la séquence PostgreSQL (SERIAL)
    // - email, role, first_name, last_name : Valeurs insérées
    // - created_at : Timestamp généré par DEFAULT now()
    // - is_archived : Valeur par défaut false
    // - archived_at : Valeur par défaut null
    // - archived_by : Valeur par défaut null
    // 
    // Note : password_hash n'est PAS retourné pour des raisons de sécurité
    const insert = await pool.query(
      `insert into users (email, password_hash, first_name, last_name, role)
       values ($1, $2, $3, $4, $5)
       returning id,
                 email,
                 role,
                 first_name,
                 last_name,
                 created_at,
                 is_archived,
                 archived_at,
                 archived_by`,
      [
        email.trim(),      // $1 : Email nettoyé (suppression espaces début/fin)
        passwordHash,      // $2 : Hash bcrypt du mot de passe (jamais le mot de passe en clair)
        firstName.trim(),  // $3 : Prénom nettoyé
        lastName.trim(),   // $4 : Nom nettoyé
        role               // $5 : Rôle validé ('admin' ou 'ra')
      ]
    );

    // ═══════════════════════════════════════════════════════════════════════════
    // ÉTAPE 5 : RETOUR DE LA RÉPONSE DE SUCCÈS
    // ═══════════════════════════════════════════════════════════════════════════
    // 
    // Status HTTP 201 Created :
    // - Indique qu'une nouvelle ressource a été créée avec succès
    // - Différent de 200 OK qui indique une opération réussie sans création
    // 
    // insert.rows[0] contient l'utilisateur créé avec toutes ses propriétés
    // Le password_hash n'est pas inclus dans la réponse (sécurité)
    return res.status(201).json(insert.rows[0]);
    
  } catch (err: any) {
    // ═══════════════════════════════════════════════════════════════════════════
    // GESTION DES ERREURS POSTGRESQL
    // ═══════════════════════════════════════════════════════════════════════════
    
    // Code PostgreSQL 23505 : Violation de contrainte UNIQUE
    // Se produit si l'email existe déjà dans la table users
    // 
    // Contrainte définie dans le schéma :
    // CREATE UNIQUE INDEX users_email_key ON users(email);
    // 
    // Pourquoi vérifier le code d'erreur ?
    // - Permet de retourner un message d'erreur spécifique et utile
    // - Évite de révéler la structure de la base de données
    // - Améliore l'expérience utilisateur (message clair)
    if (err?.code === '23505') {
      return res.status(409).json({ message: 'Email déjà utilisé.' });
    }
    
    // Pour toute autre erreur :
    // - Log l'erreur complète dans la console (pour le débogage)
    // - Retourne un message générique au client (sécurité)
    // - Status 500 Internal Server Error
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Schéma de validation Zod pour la modification d'utilisateur
 * 
 * Contraintes :
 * - email : Format email valide
 * - firstName : 1 à 50 caractères
 * - lastName : 1 à 50 caractères
 * - role : Doit être 'admin' ou 'ra'
 * 
 * Note : Le mot de passe n'est pas modifiable via cette route (voir PATCH /password)
 * 
 * @type {z.ZodObject}
 */
const UpdateUserSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  role: z.enum(['admin', 'ra']),
});

/**
 * Route PUT /api/users/:id - Modifie un utilisateur existant
 * 
 * Met à jour les informations d'un utilisateur (email, nom, prénom, rôle).
 * Le mot de passe n'est pas modifiable via cette route (voir PATCH /password).
 * Seuls les utilisateurs non archivés peuvent être modifiés.
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'admin' (requireRole)
 * - Validation stricte du payload avec Zod
 * - Trimming des champs texte
 * 
 * Flux :
 * 1. Validation de l'ID (doit être un entier)
 * 2. Validation du payload avec UpdateUserSchema
 * 3. Mise à jour en base de données (uniquement si is_archived = false)
 * 4. Retour de l'utilisateur modifié
 * 
 * Body attendu :
 * ```json
 * {
 *   "email": "newemail@example.com",
 *   "firstName": "Jean",
 *   "lastName": "Dupont",
 *   "role": "admin" | "ra"
 * }
 * ```
 * 
 * @route PUT /api/users/:id
 * @access Admin uniquement
 * @param {number} req.params.id - ID de l'utilisateur à modifier
 * @param {Object} req.body - Nouvelles données de l'utilisateur
 * @returns {Object} 200 - Utilisateur modifié
 * @returns {Object} 400 - ID ou payload invalide
 * @returns {Object} 404 - Utilisateur introuvable ou archivé
 * @returns {Object} 409 - Email déjà utilisé
 * @returns {Object} 500 - Erreur serveur
 */
usersRouter.put('/:id', requireAuth, requireRole(['admin']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const parsed = UpdateUserSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  const { email, firstName, lastName, role } = parsed.data;

  try {
    const current = await pool.query(
      'select role from users where id = $1 and is_archived = false',
      [id]
    );
    if (current.rowCount === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' });

    const currentRole = String(current.rows[0]?.role || '').toLowerCase();
    const isDemotingFromAdmin = currentRole === 'admin' && role !== 'admin';

    // Protections absentes auparavant : un admin pouvait se retirer son propre rôle,
    // ou retirer le dernier admin restant, ce qui aurait rendu la gestion des
    // utilisateurs inaccessible sans intervention directe en base de données.
    if (isDemotingFromAdmin) {
      if (id === req.user?.id) {
        return res.status(409).json({ message: 'Impossible de retirer votre propre rôle administrateur.' });
      }

      const adminCount = await pool.query(
        `select count(*)::int as count from users where role = 'admin' and is_archived = false`
      );
      if ((adminCount.rows[0]?.count ?? 0) <= 1) {
        return res.status(409).json({ message: 'Impossible : au moins un administrateur doit rester actif.' });
      }
    }

    const r = await pool.query(
      `update users
       set email = $2,
           first_name = $3,
           last_name = $4,
           role = $5
       where id = $1
         and is_archived = false
       returning id,
                 email,
                 role,
                 first_name,
                 last_name,
                 created_at,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id, email.trim(), firstName.trim(), lastName.trim(), role]
    );

    if (r.rowCount === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' });

    return res.json(r.rows[0]);
  } catch (err: any) {
    // Code PostgreSQL 23505 : violation de contrainte unique (email déjà utilisé)
    if (err?.code === '23505') {
      return res.status(409).json({ message: 'Email déjà utilisé.' });
    }
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Schéma de validation Zod pour le changement de mot de passe
 * 
 * Contraintes :
 * - password : Minimum 6 caractères
 * 
 * @type {z.ZodObject}
 */
const UpdatePasswordSchema = z.object({
  password: z.string().min(6),
});

/**
 * Route PATCH /api/users/:id/password - Change le mot de passe d'un utilisateur
 * 
 * Met à jour uniquement le mot de passe d'un utilisateur.
 * Le nouveau mot de passe est hashé avec bcrypt (12 rounds).
 * Seuls les utilisateurs non archivés peuvent avoir leur mot de passe modifié.
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'admin' (requireRole)
 * - Hashage bcrypt avec salt de 12 rounds
 * - Validation stricte du payload avec Zod
 * 
 * Flux :
 * 1. Validation de l'ID (doit être un entier)
 * 2. Validation du payload avec UpdatePasswordSchema
 * 3. Hashage du nouveau mot de passe avec bcrypt
 * 4. Mise à jour en base de données (uniquement si is_archived = false)
 * 5. Retour d'un message de confirmation
 * 
 * Body attendu :
 * ```json
 * {
 *   "password": "nouveaumotdepasse123"
 * }
 * ```
 * 
 * @route PATCH /api/users/:id/password
 * @access Admin uniquement
 * @param {number} req.params.id - ID de l'utilisateur
 * @param {Object} req.body - Nouveau mot de passe
 * @returns {Object} 200 - Confirmation de mise à jour
 * @returns {Object} 400 - ID ou payload invalide
 * @returns {Object} 404 - Utilisateur introuvable ou archivé
 * @returns {Object} 500 - Erreur serveur
 */
usersRouter.patch('/:id/password', requireAuth, requireRole(['admin']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const parsed = UpdatePasswordSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Payload invalide.' });

  const { password } = parsed.data;

  try {
    // Hashage du nouveau mot de passe avec bcrypt (12 rounds de salt)
    const passwordHash = await bcrypt.hash(password, 12);
    
    const r = await pool.query(
      `update users
       set password_hash = $2
       where id = $1
         and is_archived = false`,
      [id, passwordHash]
    );

    if (r.rowCount === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' });

    return res.json({ message: 'Mot de passe mis à jour.' });
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route PATCH /api/users/:id/archive - Archive un utilisateur (soft delete)
 * 
 * Archive un utilisateur en mettant à jour les champs d'archivage.
 * L'utilisateur archivé ne pourra plus se connecter mais ses données sont conservées.
 * Un utilisateur ne peut pas s'archiver lui-même (protection).
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'admin' (requireRole)
 * - Protection contre l'auto-archivage
 * 
 * Traçabilité :
 * - is_archived : Passé à true
 * - archived_at : Timestamp actuel (now())
 * - archived_by : ID de l'utilisateur qui effectue l'archivage
 * 
 * Flux :
 * 1. Validation de l'ID (doit être un entier)
 * 2. Vérification que l'utilisateur n'essaie pas de s'archiver lui-même
 * 3. Mise à jour des champs d'archivage (uniquement si is_archived = false)
 * 4. Retour de l'utilisateur archivé avec les métadonnées d'archivage
 * 
 * Règles métier :
 * - Un utilisateur ne peut pas s'archiver lui-même
 * - Seuls les utilisateurs non archivés peuvent être archivés
 * - L'archivage est traçable (qui et quand)
 * 
 * @route PATCH /api/users/:id/archive
 * @access Admin uniquement
 * @param {number} req.params.id - ID de l'utilisateur à archiver
 * @returns {Object} 200 - Utilisateur archivé avec métadonnées
 * @returns {Object} 400 - ID invalide ou tentative d'auto-archivage
 * @returns {Object} 404 - Utilisateur introuvable ou déjà archivé
 * @returns {Object} 500 - Erreur serveur
 */
usersRouter.patch('/:id/archive', requireAuth, requireRole(['admin']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  const archivedBy = req.user?.id ?? null;

  try {
    // Protection : empêcher l'archivage de soi-même
    if (id === req.user?.id) {
      return res.status(400).json({ message: 'Impossible de vous archiver vous-même.' });
    }

    const r = await pool.query(
      `update users
       set is_archived = true,
           archived_at = now(),
           archived_by = $2
       where id = $1
         and is_archived = false
       returning id,
                 email,
                 role,
                 first_name,
                 last_name,
                 created_at,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id, archivedBy]
    );

    if (r.rowCount === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' });

    return res.json(r.rows[0]);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/**
 * Route PATCH /api/users/:id/unarchive - Désarchive un utilisateur
 * 
 * Restaure un utilisateur archivé en réinitialisant les champs d'archivage.
 * L'utilisateur pourra à nouveau se connecter au système.
 * 
 * Sécurité :
 * - Nécessite authentification JWT (requireAuth)
 * - Nécessite rôle 'admin' (requireRole)
 * 
 * Réinitialisation :
 * - is_archived : Passé à false
 * - archived_at : Remis à null
 * - archived_by : Remis à null
 * 
 * Flux :
 * 1. Validation de l'ID (doit être un entier)
 * 2. Réinitialisation des champs d'archivage (uniquement si is_archived = true)
 * 3. Retour de l'utilisateur désarchivé
 * 
 * Règles métier :
 * - Seuls les utilisateurs archivés peuvent être désarchivés
 * - Toutes les métadonnées d'archivage sont effacées
 * 
 * @route PATCH /api/users/:id/unarchive
 * @access Admin uniquement
 * @param {number} req.params.id - ID de l'utilisateur à désarchiver
 * @returns {Object} 200 - Utilisateur désarchivé
 * @returns {Object} 400 - ID invalide
 * @returns {Object} 404 - Utilisateur introuvable ou non archivé
 * @returns {Object} 500 - Erreur serveur
 */
usersRouter.patch('/:id/unarchive', requireAuth, requireRole(['admin']), async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Identifiant invalide.' });

  try {
    const r = await pool.query(
      `update users
       set is_archived = false,
           archived_at = null,
           archived_by = null
       where id = $1
         and is_archived = true
       returning id,
                 email,
                 role,
                 first_name,
                 last_name,
                 created_at,
                 is_archived,
                 archived_at,
                 archived_by`,
      [id]
    );

    if (r.rowCount === 0) return res.status(404).json({ message: 'Utilisateur introuvable ou non archivé.' });

    return res.json(r.rows[0]);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

/** @} */
