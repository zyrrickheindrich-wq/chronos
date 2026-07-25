/**
 * @file types_complete.h
 * @brief Documentation complète de tous les types, interfaces et structures du projet
 * 
 * @details
 * Ce fichier documente TOUS les types utilisés dans le projet Gestion Horaires.
 * Il est organisé par domaine métier pour faciliter la navigation.
 * 
 * Domaines couverts :
 * - Authentification (AuthRole, AuthUser, JWT)
 * - Planification (Planning, TimeSlot, Status)
 * - Affectation (Assignment, ConflictCheck)
 * - Entités (Professor, Room, Course, User)
 * - API (ApiResponse, ErrorResponse)
 * - Validation (Zod schemas)
 */

/**
 * @namespace Types
 * @brief Espace de noms pour tous les types de données du projet
 * 
 * @details
 * Cet espace de noms regroupe tous les types TypeScript, interfaces,
 * et structures utilisés dans le projet. Il sert de référence centrale
 * pour comprendre les contrats de données entre les modules.
 */

// ═══════════════════════════════════════════════════════════════════════════
// AUTHENTIFICATION ET SÉCURITÉ
// ═══════════════════════════════════════════════════════════════════════════

/**
 * @typedef {('admin'|'ra')} AuthRole
 * @memberof Types
 * @brief Rôles d'authentification supportés par l'application
 * 
 * @details
 * Définit les deux rôles utilisateur possibles dans le système :
 * 
 * - **'admin'** : Administrateur système
 *   - Gestion complète des utilisateurs (CRUD)
 *   - Accès à toutes les routes d'administration
 *   - Peut archiver/désarchiver n'importe quelle entité
 * 
 * - **'ra'** : Responsable d'Admission
 *   - Gestion des plannings, cours, salles, professeurs
 *   - Création d'affectations
 *   - Consultation des utilisateurs (pas modification)
 * 
 * @note Les rôles sont vérifiés par le middleware requireRole()
 * @see DbRole pour la version base de données (en majuscules)
 */

/**
 * @typedef {('ADMIN'|'RA')} DbRole
 * @memberof Types
 * @brief Rôles stockés en base de données PostgreSQL
 * 
 * @details
 * Format des rôles dans la base de données. Différent de AuthRole pour respecter
 * les conventions PostgreSQL (ENUM en majuscules).
 * 
 * Conversion automatique :
 * - DB 'ADMIN' → API 'admin'
 * - DB 'RA' → API 'ra'
 * 
 * @note La normalisation est faite dans middleware/auth.ts
 */

/**
 * @typedef {Object} AuthUser
 * @memberof Types
 * @brief Utilisateur authentifié avec token JWT valide
 * 
 * @details
 * Structure représentant un utilisateur après authentification réussie.
 * Cette structure est automatiquement attachée à req.user par requireAuth.
 * 
 * @property {number} id - Identifiant unique de l'utilisateur en DB
 * @property {AuthRole|DbRole} role - Rôle de l'utilisateur
 * 
 * @example
 * // Dans une route protégée
 * app.get('/api/me', requireAuth, (req, res) => {
 *   const user: AuthUser = req.user;
 *   console.log(user.id, user.role);
 * });
 */

/**
 * @typedef {Object} JWTPayload
 * @memberof Types
 * @brief Payload contenu dans un token JWT signé
 * 
 * @details
 * Données encodées dans le JWT généré par signToken().
 * Durée de validité configurable via env.JWT_EXPIRES_IN.
 * 
 * @property {number} id - ID de l'utilisateur
 * @property {AuthRole} role - Rôle de l'utilisateur
 * @property {number} iat - Timestamp d'émission (auto)
 * @property {number} exp - Timestamp d'expiration (auto)
 */

// ═══════════════════════════════════════════════════════════════════════════
// PLANIFICATION ET CRÉNEAUX HORAIRES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * @typedef {Object} TimeSlot
 * @memberof Types
 * @brief Créneau horaire pour la détection de conflits
 * 
 * @details
 * Représente une plage horaire précise utilisée dans les vérifications
 * de conflits (professeurs et salles).
 * 
 * @property {string} date - Date au format ISO 'YYYY-MM-DD' (ex: '2026-03-24')
 * @property {string} startTime - Heure de début 'HH:MM' (ex: '09:00')
 * @property {string} endTime - Heure de fin 'HH:MM' (ex: '11:00')
 * 
 * @note endTime DOIT être strictement supérieur à startTime
 * 
 * @example
 * const slot: TimeSlot = {
 *   date: '2026-03-24',
 *   startTime: '09:00',
 *   endTime: '11:00'
 * };
 */

/**
 * @typedef {('PLANNED'|'CANCELLED'|'TO_FIX')} PlanningStatus
 * @memberof Types
 * @brief Statuts possibles d'une planification
 * 
 * @details
 * États du cycle de vie d'une planification :
 * 
 * - **PLANNED** : Planification active avec professeur affecté
 *   - Visible dans le calendrier
 *   - Modifications limitées
 * 
 * - **CANCELLED** : Planification annulée
 *   - Conservée pour historique
 *   - Non visible dans le calendrier actif
 *   - Peut être réactivée
 * 
 * - **TO_FIX** : Planification problématique
 *   - Nécessite intervention RA
 *   - Ex: conflit détecté après création
 */

/**
 * @typedef {Object} Planning
 * @memberof Types
 * @brief Entité Planification - Séance de cours programmée
 * 
 * @details
 * Structure complète d'une planification dans la base de données.
 * Représente une séance de cours à un moment donné dans une salle.
 * 
 * @property {number} id - Identifiant unique auto-incrémenté
 * @property {number} course_id - ID du cours (FK vers courses.id)
 * @property {number} room_id - ID de la salle (FK vers rooms.id)
 * @property {string} day_date - Date 'YYYY-MM-DD'
 * @property {string} start_time - Heure début 'HH:MM:SS'
 * @property {string} end_time - Heure fin 'HH:MM:SS'
 * @property {PlanningStatus} status - Statut actuel
 * @property {Date} created_at - Timestamp de création
 * @property {Date} updated_at - Timestamp dernière modification
 * 
 * @note Une planification peut avoir 0 ou 1 affectation (assignment)
 */

/**
 * @typedef {Object} ConflictCheck
 * @memberof Types
 * @brief Paramètres pour la vérification de conflits
 * 
 * @details
 * Objet transmis aux fonctions de détection de conflits du conflictService.
 * Permet d'exclure des IDs lors des modifications.
 * 
 * @property {number} professorId - ID du professeur à vérifier
 * @property {TimeSlot} timeSlot - Créneau à tester
 * @property {number} [planningId] - ID à exclure (optionnel)
 * @property {number} [assignmentId] - ID à exclure (optionnel)
 */

// ═══════════════════════════════════════════════════════════════════════════
// AFFECTATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * @typedef {Object} Assignment
 * @memberof Types
 * @brief Entité Affectation - Lien professeur-planification
 * 
 * @details
 * Représente l'affectation d'un professeur à une planification.
 * Cette relation garantit qu'un cours a un enseignant désigné.
 * 
 * Contraintes :
 * - Un professeur ne peut pas avoir 2 affectations sur le même créneau
 * - Une planification ne peut avoir qu'une seule affectation active
 * 
 * @property {number} id - ID auto-incrémenté
 * @property {number} planning_id - FK vers plannings.id (UNIQUE)
 * @property {number} professor_id - FK vers professors.id
 * @property {Date} created_at - Date de l'affectation
 */

// ═══════════════════════════════════════════════════════════════════════════
// ENTITÉS MÉTIER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * @typedef {Object} Professor
 * @memberof Types
 * @brief Entité Professeur avec spécialité et disponibilités
 * 
 * @details
 * Représente un professeur pouvant enseigner dans le système.
 * Possède une spécialité (utilisée pour matching) et des disponibilités hebdomadaires.
 * 
 * @property {number} id - ID unique
 * @property {string} first_name - Prénom
 * @property {string} last_name - Nom de famille
 * @property {string} email - Email professionnel (unique)
 * @property {string} specialty - Spécialité d'enseignement (ex: 'Informatique')
 * @property {boolean} is_archived - Si archivé (soft delete)
 * @property {Date} archived_at - Date d'archivage (si applicable)
 * @property {number} archived_by - User_id qui a archivé
 */

/**
 * @typedef {Object} ProfessorAvailability
 * @memberof Types
 * @brief Disponibilité hebdomadaire d'un professeur
 * 
 * @details
 * Représente un créneau où un professeur est disponible pour enseigner.
 * Utilisé pour vérifier la disponibilité avant affectation.
 * 
 * @property {number} id - ID unique
 * @property {number} professor_id - FK vers professors.id
 * @property {string} day_of_week - Jour ('monday', 'tuesday'...)
 * @property {string} start_time - Heure début disponibilité
 * @property {string} end_time - Heure fin disponibilité
 */

/**
 * @typedef {('classe'|'labo')} RoomType
 * @memberof Types
 * @brief Types de salles supportés
 * 
 * @details
 * - **'classe'** : Salle de cours standard (tables, tableau)
 * - **'labo'** : Laboratoire informatique ou scientifique
 * 
 * Utilisé pour la compatibilité salle/cours.
 */

/**
 * @typedef {Object} Room
 * @memberof Types
 * @brief Entité Salle de classe
 * 
 * @details
 * Représente une salle physique où des cours peuvent avoir lieu.
 * 
 * @property {number} id - ID unique
 * @property {string} code - Code de la salle (ex: 'A-205')
 * @property {number} capacity - Nombre de places
 * @property {RoomType} type - Type de salle
 * @property {boolean} is_archived - Si archivée
 */

/**
 * @typedef {Object} Course
 * @memberof Types
 * @brief Entité Cours du catalogue académique
 * 
 * @details
 * Représente un cours offert dans un programme académique.
 * 
 * @property {number} id - ID unique
 * @property {string} code - Code du cours (ex: 'INF1050')
 * @property {string} name - Nom complet du cours
 * @property {string} program - Programme d'étude
 * @property {RoomType} required_room_type - Type de salle requis
 * @property {boolean} is_archived - Si archivé
 */

/**
 * @typedef {Object} CourseContext
 * @memberof Types
 * @brief Contexte d'un cours pour matching avec spécialité professeur
 * 
 * @details
 * Structure simplifiée du cours utilisée par isProfessorCompatibleWithCourse()
 * pour déterminer si un professeur peut enseigner le cours.
 * 
 * @property {string} [code] - Code du cours (optionnel)
 * @property {string} [name] - Nom du cours (optionnel)
 * @property {string} [program] - Programme (optionnel)
 */

/**
 * @typedef {Object} User
 * @memberof Types
 * @brief Entité Utilisateur du système (admin ou RA)
 * 
 * @details
 * Compte utilisateur permettant l'accès à l'application.
 * 
 * @property {number} id - ID unique
 * @property {string} email - Email (unique)
 * @property {string} password_hash - Hash bcrypt du mot de passe
 * @property {DbRole} role - Rôle (ADMIN ou RA)
 * @property {boolean} is_archived - Si compte archivé
 * @property {Date} created_at - Date de création
 */

// ═══════════════════════════════════════════════════════════════════════════
// API ET RÉPONSES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * @typedef {Object} ApiResponse
 * @memberof Types
 * @brief Format standard des réponses API
 * 
 * @details
 * Structure uniforme pour toutes les réponses JSON de l'API REST.
 * 
 * @property {boolean} success - true si succès, false si erreur
 * @property {string} [message] - Message descriptif
 * @property {*} [data] - Données retournées (si succès)
 * @property {string[]} [errors] - Liste d'erreurs (si échec)
 */

/**
 * @typedef {Object} ErrorResponse
 * @memberof Types
 * @brief Format des réponses d'erreur HTTP
 * 
 * @details
 * Retourné pour les codes HTTP 4xx et 5xx.
 * 
 * @property {string} message - Message d'erreur
 * @property {number} [code] - Code d'erreur métier
 * @property {Object} [details] - Détails additionnels
 */

/**
 * @typedef {Object} LoginRequest
 * @memberof Types
 * @brief Corps de requête pour POST /api/auth/login
 * 
 * @property {string} email - Email de connexion
 * @property {string} password - Mot de passe en clair (transmis HTTPS)
 */

/**
 * @typedef {Object} LoginResponse
 * @memberof Types
 * @brief Réponse de POST /api/auth/login (succès)
 * 
 * @property {string} token - Token JWT à utiliser pour les requêtes suivantes
 * @property {Object} user - Informations utilisateur
 * @property {number} user.id - ID
 * @property {string} user.email - Email
 * @property {AuthRole} user.role - Rôle
 */

// ═══════════════════════════════════════════════════════════════════════════
// CODES D'ERREUR HTTP UTILISÉS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * @typedef {number} HttpStatusCode
 * @memberof Types
 * @brief Codes HTTP utilisés dans l'API
 * 
 * @details
 * Codes standard HTTP retournés par l'API :
 * 
 * **Succès 2xx :**
 * - 200 OK : Requête réussie avec données
 * - 201 Created : Ressource créée avec succès
 * - 204 No Content : Succès sans données (DELETE)
 * 
 * **Erreurs client 4xx :**
 * - 400 Bad Request : Payload invalide
 * - 401 Unauthorized : Non authentifié (JWT manquant/invalide)
 * - 403 Forbidden : Authentifié mais pas autorisé (rôle insuffisant)
 * - 404 Not Found : Ressource introuvable
 * - 409 Conflict : Conflit métier (double affectation, etc.)
 * - 422 Unprocessable : Validation Zod échouée
 * 
 * **Erreurs serveur 5xx :**
 * - 500 Internal Server Error : Erreur générique
 * - 503 Service Unavailable : DB indisponible
 */
