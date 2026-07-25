/**
 * @mainpage Gestion d'Horaires - Documentation API Backend
 * 
 * @section intro Introduction
 * Application web de gestion d'horaires académiques avec détection automatique 
 * de conflits et système de contrôle d'accès par rôles (RBAC).
 * 
 * @section features Fonctionnalités principales
 * - Authentification JWT sécurisée
 * - Détection automatique des conflits (salles et professeurs)
 * - Documentation API Swagger interactive
 * - Tests automatisés avec Jest
 * - CI/CD avec GitHub Actions
 * 
 * @section tech Stack technique
 * - Frontend: React 18 + TypeScript + TailwindCSS
 * - Backend: Node.js + Express + TypeScript
 * - Base de données: PostgreSQL 14
 * - Authentification: JWT
 * 
 * @section install Installation
 * @code
 * npm install
 * npm run migrate
 * npm run dev
 * @endcode
 */

/**
 * @defgroup auth_routes Routes d'authentification
 * @brief Endpoints pour la connexion et la gestion des sessions
 * 
 * @details
 * Ce module gère l'authentification des utilisateurs via JWT.
 * - POST /api/auth/login : Connexion utilisateur
 * - GET /api/auth/me : Informations de l'utilisateur connecté
 */

/**
 * @defgroup assignment_routes Routes d'affectations
 * @brief Gestion des affectations professeur-planification
 * 
 * @details
 * Ce module gère l'affectation des professeurs aux planifications.
 * Vérifie les conflits d'horaires et la compatibilité des spécialités.
 */

/**
 * @defgroup planning_routes Routes de planifications
 * @brief Gestion des séances de cours (planifications)
 * 
 * @details
 * Ce module gère les planifications des cours dans les salles.
 * Détecte les conflits de salle et gère les statuts des planifications.
 */

/**
 * @defgroup course_routes Routes de cours
 * @brief Gestion des cours et programmes
 * 
 * @details
 * Ce module gère les cours disponibles dans le système,
 * avec leurs spécialités et niveaux associés.
 */

/**
 * @defgroup professor_routes Routes de professeurs
 * @brief Gestion des professeurs et de leurs disponibilités
 * 
 * @details
 * Ce module gère les professeurs, leurs spécialités,
 * et leurs créneaux de disponibilité hebdomadaires.
 */

/**
 * @defgroup room_routes Routes de salles
 * @brief Gestion des salles de classe
 * 
 * @details
 * Ce module gère les salles disponibles pour les cours,
 * avec leurs capacités et équipements.
 */

/**
 * @defgroup user_routes Routes d'utilisateurs
 * @brief Gestion des utilisateurs du système
 * 
 * @details
 * Ce module gère les comptes utilisateurs (admin et RA),
 * avec leurs rôles et permissions.
 */

/**
 * @defgroup auth_functions Fonctions d'authentification
 * @brief Middleware et utilitaires JWT
 * 
 * @details
 * Fonctions pour signer et vérifier les tokens JWT,
 * et middleware d'authentification Express.
 */

/**
 * @defgroup conflict_services Services de conflits
 * @brief Détection et gestion des conflits d'horaires
 * 
 * @details
 * Services pour détecter les conflits de disponibilité
 * des professeurs et des salles.
 */

/**
 * @defgroup compatibility_services Services de compatibilité
 * @brief Vérification de compatibilité professeur-cours
 * 
 * @details
 * Services pour vérifier si un professeur peut enseigner
 * un cours selon sa spécialité.
 */

/**
 * @defgroup rbac_functions Fonctions RBAC
 * @brief Contrôle d'accès basé sur les rôles
 * 
 * @details
 * Middleware et fonctions pour gérer les permissions
 * selon les rôles (admin, ra).
 */
