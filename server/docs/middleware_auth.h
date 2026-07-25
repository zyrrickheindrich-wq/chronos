/**
 * @file middleware_auth.h
 * @brief Documentation du middleware d'authentification JWT
 * 
 * Ce module gère l'authentification des utilisateurs via JSON Web Tokens (JWT).
 * Il fournit des fonctions pour générer des tokens, vérifier leur validité,
 * et protéger les routes nécessitant une authentification.
 * 
 * @section overview Vue d'ensemble
 * 
 * Le middleware d'authentification est responsable de :
 * - Générer des tokens JWT pour les utilisateurs authentifiés
 * - Vérifier la validité des tokens dans les requêtes entrantes
 * - Extraire et attacher les informations utilisateur aux objets Request
 * - Normaliser les rôles entre différents formats (ADMIN/admin, RA/ra)
 * 
 * @section security Sécurité
 * 
 * - Les tokens sont signés avec une clé secrète configurée dans JWT_SECRET
 * - La durée d'expiration est configurée via JWT_EXPIRES_IN
 * - Les tokens invalides ou expirés sont rejetés automatiquement
 * - Les informations utilisateur sont extraites de la base de données à chaque requête
 * 
 * @section usage Utilisation
 * 
 * Pour protéger une route :
 * @code
 * import { requireAuth } from './middleware/auth.js';
 * 
 * app.get('/api/protected', requireAuth, (req, res) => {
 *   // req.user contient les informations de l'utilisateur authentifié
 * });
 * @endcode
 * 
 * Pour vérifier un rôle spécifique :
 * @code
 * import { requireRole } from './middleware/auth.js';
 * 
 * app.get('/api/admin', requireAuth, requireRole('admin'), (req, res) => {
 *   // Seuls les administrateurs peuvent accéder à cette route
 * });
 * @endcode
 */

/**
 * @defgroup auth_functions Fonctions d'authentification
 * @brief Fonctions principales du middleware d'authentification
 */

/**
 * @fn normalizeRole(role: unknown): AuthRole
 * @memberof auth_functions
 * @brief Normalise un rôle en format standard
 * 
 * Convertit un rôle de n'importe quel format (ADMIN, admin, Admin)
 * en format normalisé ('admin' ou 'ra').
 * 
 * @param role Rôle à normaliser (peut être undefined, string, etc.)
 * @returns Rôle normalisé ('admin' ou 'ra')
 * 
 * @example
 * normalizeRole('ADMIN'); // retourne 'admin'
 * normalizeRole('ra'); // retourne 'ra'
 * normalizeRole(undefined); // retourne 'ra'
 */

/**
 * @fn generateToken(user: AuthUser): string
 * @memberof auth_functions
 * @brief Génère un token JWT pour un utilisateur
 * 
 * Crée un JSON Web Token signé contenant les informations de l'utilisateur.
 * Le token expire après la durée configurée dans JWT_EXPIRES_IN.
 * 
 * @param user Utilisateur pour lequel générer le token
 * @returns Token JWT signé sous forme de string
 * 
 * @example
 * const token = generateToken({ id: 1, role: 'admin' });
 * // token contient un JWT valide pour 24h (configuration par défaut)
 */

/**
 * @fn verifyToken(token: string): Promise<AuthUser | null>
 * @memberof auth_functions
 * @brief Vérifie la validité d'un token JWT
 * 
 * Décode et vérifie la signature d'un token JWT.
 * Retourne les informations utilisateur si le token est valide.
 * 
 * @param token Token JWT à vérifier
 * @returns Promise résolue avec les infos utilisateur ou null si invalide
 * 
 * @example
 * const user = await verifyToken('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...');
 * if (user) {
 *   console.log('Utilisateur authentifié:', user.id);
 * }
 */

/**
 * @fn requireAuth(req: Request, res: Response, next: NextFunction): void
 * @memberof auth_functions
 * @brief Middleware d'authentification obligatoire
 * 
 * Vérifie la présence et la validité d'un token JWT dans l'en-tête Authorization.
 * Attache les informations utilisateur à req.user si l'authentification réussit.
 * 
 * @param req Objet Request Express
 * @param res Objet Response Express  
 * @param next Fonction next Express
 * 
 * @example
 * app.get('/api/profile', requireAuth, (req, res) => {
 *   res.json(req.user); // req.user est garanti d'exister
 * });
 */

/**
 * @fn requireRole(requiredRole: AuthRole): (req: Request, res: Response, next: NextFunction) => void
 * @memberof auth_functions
 * @brief Middleware de vérification de rôle
 * 
 * Vérifie que l'utilisateur authentifié possède le rôle requis.
 * Doit être utilisé après requireAuth.
 * 
 * @param requiredRole Rôle requis pour accéder à la ressource
 * @returns Middleware Express
 * 
 * @example
 * app.get('/api/admin', requireAuth, requireRole('admin'), handler);
 * app.get('/api/ra', requireAuth, requireRole('ra'), handler);
 */

/**
 * @section errors Gestion des erreurs
 * 
 * Le middleware génère les erreurs HTTP suivantes :
 * - 401 Unauthorized : Token manquant, invalide ou expiré
 * - 403 Forbidden : Utilisateur authentifié mais rôle insuffisant
 * - 500 Internal Server Error : Erreur lors de la vérification en base de données
 * 
 * Les erreurs incluent un message descriptif dans le corps de la réponse.
 */

/**
 * @section performance Performance
 * 
 * - Chaque requête authentifiée effectue une requête SQL pour récupérer l'utilisateur
 * - Les tokens sont vérifiés de manière asynchrone pour ne pas bloquer
 * - La mise en cache des utilisateurs pourrait améliorer les performances
 * - La durée de vie des tokens devrait être configurée selon les besoins de sécurité
 */
