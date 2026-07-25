/**
 * @file doxygen_groups.h
 * @brief Définition des groupes Doxygen pour organiser la documentation
 * 
 * Ce fichier centralise tous les groupes de documentation du projet
 * pour une navigation claire dans l'interface Doxygen.
 */

/**
 * @defgroup auth_routes Routes d'authentification
 * @ingroup routes
 * @brief Endpoints pour la connexion et la gestion des sessions
 * 
 * @details
 * Ce module gère l'authentification des utilisateurs via JWT.
 * 
 * Routes disponibles :
 * - POST /api/auth/login : Connexion utilisateur
 * - GET /api/auth/me : Informations de l'utilisateur connecté
 * 
 * Sécurité :
 * - Validation des entrées avec Zod
 * - Hashage bcrypt des mots de passe
 * - Tokens JWT avec expiration configurable
 */

/**
 * @defgroup assignment_routes Routes d'affectations
 * @ingroup routes
 * @brief Gestion des affectations professeur-planification
 * 
 * @details
 * Ce module gère l'affectation des professeurs aux planifications de cours.
 * 
 * Règles métier implémentées :
 * - Anti-conflit : Un professeur ne peut être affecté à 2 séances simultanées
 * - Compatibilité : La spécialité du professeur doit correspondre au cours
 * - Disponibilité : Vérification des créneaux de disponibilité
 * - Unicité : Une planification ne peut avoir qu'un seul professeur
 * 
 * Routes :
 * - GET /api/assignments : Liste des affectations
 * - POST /api/assignments : Créer une affectation
 * - DELETE /api/assignments/:id : Supprimer une affectation
 */

/**
 * @defgroup planning_routes Routes de planifications
 * @ingroup routes
 * @brief Gestion des séances de cours (planifications)
 * 
 * @details
 * Ce module est le cœur du système de gestion horaire.
 * 
 * Fonctionnalités :
 * - CRUD complet des planifications
 * - Détection de conflits de salle
 * - Gestion des statuts (PLANNED, CANCELLED, TO_FIX)
 * - Filtrage par date, salle, cours
 * 
 * Routes :
 * - GET /api/plannings : Liste avec filtres
 * - POST /api/plannings : Créer une planification
 * - PUT /api/plannings/:id : Modifier
 * - PATCH /api/plannings/:id/cancel : Annuler
 * - DELETE /api/plannings/:id : Supprimer
 */

/**
 * @defgroup course_routes Routes de cours
 * @ingroup routes
 * @brief Gestion des cours et programmes
 * 
 * @details
 * Gestion du catalogue de cours avec leurs spécialités.
 * 
 * Routes :
 * - GET /api/courses : Liste des cours
 * - POST /api/courses : Créer un cours
 * - PUT /api/courses/:id : Modifier
 * - DELETE /api/courses/:id : Supprimer
 */

/**
 * @defgroup professor_routes Routes de professeurs
 * @ingroup routes
 * @brief Gestion des professeurs et disponibilités
 * 
 * @details
 * Gestion des professeurs avec leurs spécialités et disponibilités hebdomadaires.
 * 
 * Routes :
 * - GET /api/professors : Liste des professeurs
 * - POST /api/professors : Créer
 * - PUT /api/professors/:id : Modifier
 * - DELETE /api/professors/:id : Supprimer
 * - GET /api/professors/:id/availabilities : Disponibilités
 */

/**
 * @defgroup room_routes Routes de salles
 * @ingroup routes
 * @brief Gestion des salles de classe
 * 
 * @details
 * Gestion des salles avec leurs capacités et équipements.
 * 
 * Routes :
 * - GET /api/rooms : Liste des salles
 * - POST /api/rooms : Créer
 * - PUT /api/rooms/:id : Modifier
 * - DELETE /api/rooms/:id : Supprimer
 */

/**
 * @defgroup user_routes Routes d'utilisateurs
 * @ingroup routes
 * @brief Gestion des comptes utilisateurs
 * 
 * @details
 * Administration des comptes utilisateurs du système (admin et RA).
 * 
 * Routes :
 * - GET /api/users : Liste
 * - POST /api/users : Créer
 * - PUT /api/users/:id : Modifier
 * - DELETE /api/users/:id : Supprimer
 * - PATCH /api/users/:id/archive : Archiver
 */

/**
 * @defgroup auth_functions Fonctions d'authentification
 * @ingroup middleware
 * @brief Middleware et utilitaires JWT
 * 
 * @details
 * Fonctions pour la gestion des tokens JWT et la protection des routes.
 * 
 * Fonctions principales :
 * - signToken() : Génération de tokens
 * - requireAuth() : Middleware de vérification JWT
 */

/**
 * @defgroup rbac_functions Fonctions RBAC
 * @ingroup middleware
 * @brief Contrôle d'accès basé sur les rôles
 * 
 * @details
 * Gestion des permissions selon les rôles (admin, ra).
 * 
 * Fonctions :
 * - requireRole() : Vérification des rôles autorisés
 */

/**
 * @defgroup conflict_services Services de conflits
 * @ingroup services
 * @brief Détection des conflits d'horaires
 * 
 * @details
 * Services pour détecter les chevauchements d'horaires.
 * 
 * Algorithmes :
 * - Détection conflit professeur
 * - Détection conflit salle
 * - Vérification disponibilités
 * 
 * Fonctions :
 * - checkProfessorConflict()
 * - checkRoomConflict()
 * - hasProfessorAvailability()
 */

/**
 * @defgroup compatibility_services Services de compatibilité
 * @ingroup services
 * @brief Vérification professeur-cours
 * 
 * @details
 * Vérifie si un professeur peut enseigner un cours selon sa spécialité.
 * 
 * Fonctions :
 * - isProfessorCompatibleWithCourse()
 * - getProfessorSpecialties()
 * - getCourseSpecialties()
 */

/**
 * @defgroup database Database
 * @ingroup core
 * @brief Connexion et gestion PostgreSQL
 * 
 * @details
 * Configuration de la connexion à la base de données PostgreSQL.
 * 
 * Composants :
 * - Pool de connexions
 * - Gestion des transactions
 * - Requêtes paramétrées
 */

/**
 * @defgroup utils Utilitaires
 * @ingroup core
 * @brief Fonctions utilitaires
 * 
 * @details
 * Fonctions helper utilisées dans tout le projet.
 * 
 * Modules :
 * - statusMapping : Conversion des statuts
 * - Validation : Schémas Zod
 */
