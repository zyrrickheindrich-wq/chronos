/**
 * @file app_main.h
 * @brief Documentation de l'application principale Express
 * 
 * Ce fichier configure l'application Express avec tous les middlewares nécessaires
 * et enregistre toutes les routes de l'API. Il gère la configuration CORS pour
 * permettre les requêtes cross-origin depuis le frontend React.
 * 
 * @section architecture Architecture de l'API
 * 
 * L'API REST est organisée en modules fonctionnels :
 * - /api/health : Vérification de l'état de santé de l'application et de la base de données
 * - /api/auth : Authentification (login, récupération profil utilisateur)
 * - /api/users : Gestion des utilisateurs (CRUD, archivage)
 * - /api/courses : Gestion des cours (CRUD, archivage)
 * - /api/rooms : Gestion des salles (CRUD, archivage)
 * - /api/professors : Gestion des professeurs et disponibilités (CRUD, archivage)
 * - /api/assignments : Gestion des affectations professeur-planification
 * - /api/plannings : Gestion des planifications (CRUD, annulation, réactivation)
 * 
 * @section middlewares Middlewares configurés
 * 
 * - CORS : Autorise les requêtes depuis localhost:3000, 5173, 3001, 3003
 * - express.json : Parse les requêtes JSON (limite 1MB)
 * - Routes : Enregistrement de tous les routers de l'application
 * 
 * @section security Sécurité
 * 
 * - CORS configuré avec credentials et méthodes HTTP spécifiques
 * - Limite de taille de payload à 1MB pour éviter les attaques DoS
 * - Authentification JWT gérée par les middlewares requireAuth et requireRole
 * 
 * @section demo Démonstration vidéo
 * 
 * @par Vidéo complète de démonstration (12 minutes)
 * 
 * @htmlonly
<div style="background-color: #e8f4fd; border: 2px solid #2196F3; padding: 15px; margin: 10px 0; border-radius: 8px;">
  <h3 style="color: #1976D2; margin-top: 0;"> Démonstration vidéo complète</h3>
  <p><strong>Durée :</strong> 12 minutes</p>
  <p><strong>Contenu :</strong> Authentification, détection de conflits, Swagger, tests CI/CD</p>
  <p>
    <a href="https://www.youtube.com/watch?v=QZh_xIUQR1M" target="_blank" style="background-color: #ff0000; color: white; padding: 8px 16px; text-decoration: none; border-radius: 4px; font-weight: bold;">
      Regarder la vidéo sur YouTube
    </a>
  </p>
</div>
@endhtmlonly
 * 
 * @see https://www.youtube.com/watch?v=QZh_xIUQR1M "Démonstration complète du projet"
 * @see https://github.com/gais06000/projet-exercice-git "Dépôt GitHub"
 */

/**
 * @defgroup app_functions Fonctions principales de l'application
 * @brief Fonctions de configuration et démarrage de l'application
 */

/**
 * @fn setupSwagger(app: Express): void
 * @memberof app_functions
 * @brief Configure la documentation Swagger
 * 
 * Met en place la documentation interactive de l'API via Swagger UI.
 * Définit les informations de base de l'API et les schémas de sécurité.
 * 
 * @param app Instance Express à configurer
 * 
 * @example
 * setupSwagger(app);
 * // L'API est maintenant documentée sur /api-docs
 */

/**
 * @fn createApp(): Express
 * @memberof app_functions
 * @brief Crée et configure l'application Express
 * 
 * Initialise une nouvelle application Express avec tous les middlewares
 * nécessaires et enregistre toutes les routes de l'API.
 * 
 * @returns Instance Express configurée prête à être démarrée
 * 
 * @example
 * const app = createApp();
 * app.listen(3000, () => console.log('Server running'));
 */

/**
 * @section configuration Configuration
 * 
 * Variables d'environnement requises :
 * - PORT : Port d'écoute du serveur (défaut: 3000)
 * - NODE_ENV : Environnement (development/production)
 * - DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD : Configuration base de données
 * - JWT_SECRET : Clé secrète pour les tokens JWT
 * - JWT_EXPIRES_IN : Durée d'expiration des tokens (défaut: 24h)
 * 
 * @section cors CORS Configuration
 * 
 * Origines autorisées :
 * - http://localhost:3000 (React development)
 * - http://localhost:5173 (Vite development)
 * - http://localhost:3001 (Alternative development)
 * - http://localhost:3003 (Testing)
 * 
 * Méthodes HTTP autorisées : GET, POST, PUT, DELETE, OPTIONS
 * Headers autorisés : Content-Type, Authorization
 * Credentials : supportés pour les cookies et authentification
 * 
 * @section error_handling Gestion des erreurs
 * 
 * L'application utilise un middleware de gestion d'erreurs global qui :
 * - Log les erreurs en développement
 * - Retourne des réponses HTTP appropriées
 * - Masque les détails sensibles en production
 * - Gère les erreurs de validation et de base de données
 */
