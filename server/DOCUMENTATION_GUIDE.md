# Guide de Documentation Doxygen Complète

## Format attendu pour chaque fonction

```typescript
/**
 * @brief [Description courte en 5-10 mots]
 * 
 * @description
 * [Description longue détaillée expliquant ce que fait la fonction,
 *  pourquoi elle existe, son rôle dans l'architecture globale]
 * 
 * Algorithme détaillé (si applicable) :
 * 1. Étape 1 : [explication]
 * 2. Étape 2 : [explication]
 * 3. Étape 3 : [explication]
 * 
 * @param {Type} nomParam - [Description du paramètre]
 *                           [Contraintes éventuelles]
 * @returns {Type} - [Description de la valeur retournée]
 *                   [Valeurs possibles]
 * @throws {Error} - [Conditions d'erreur]
 * 
 * @pre [Conditions préalables]
 * @post [Conditions après exécution]
 * 
 * @note [Notes importantes]
 * @warning [Avertissements]
 * @todo [Éléments à faire]
 * 
 * @example
 * // Cas d'utilisation 1
 * const result = maFonction(param1, param2);
 * console.log(result); // Affiche: xxx
 * 
 * @see [Références vers autres fonctions]
 * @ingroup [Groupe Doxygen]
 */
```

## Checklist Documentation

Pour chaque fichier, vérifier :
- [ ] En-tête de fichier avec @file, @brief, @description
- [ ] @defgroup ou @ingroup pour le regroupement
- [ ] Imports documentés si non-standard
- [ ] Chaque fonction exportée a sa documentation complète
- [ ] Chaque paramètre est documenté avec type et description
- [ ] Retour de fonction documenté
- [ ] Erreurs possibles documentées (@throws)
- [ ] Exemple d'utilisation fourni (@example)
- [ ] Références croisées ajoutées (@see)
- [ ] Fermeture de groupe @{ @} si utilisé

## Groupes Doxygen disponibles

- @defgroup auth_routes - Routes d'authentification
- @defgroup assignment_routes - Routes d'affectations
- @defgroup planning_routes - Routes de planifications
- @defgroup course_routes - Routes de cours
- @defgroup professor_routes - Routes de professeurs
- @defgroup room_routes - Routes de salles
- @defgroup user_routes - Routes d'utilisateurs
- @defgroup auth_functions - Fonctions d'authentification
- @defgroup rbac_functions - Fonctions RBAC
- @defgroup conflict_services - Services de conflits
- @defgroup compatibility_services - Services de compatibilité
- @defgroup database - Database
- @defgroup utils - Utilitaires

## Exemple concret - Fonction complexe

```typescript
/**
 * @brief Crée une affectation professeur-planification
 * 
 * @description
 * Cette route implémente l'affectation d'un professeur à une planification
 * de cours avec validation complète des règles métier.
 * 
 * Processus de validation (10 étapes) :
 * 1. Validation du payload (professorId, planningId)
 * 2. Vérification existence de la planification
 * 3. Vérification planification non archivée
 * 4. Vérification planification n'a pas déjà un professeur
 * 5. Vérification existence du professeur
 * 6. Vérification professeur non archivé
 * 7. Récupération des détails du cours
 * 8. Vérification compatibilité spécialité
 * 9. Vérification conflit horaire professeur
 * 10. Vérification disponibilité professeur
 * 
 * Si toutes les validations passent :
 * - Insertion de l'affectation dans assignments
 * - Mise à jour du statut de la planification à 'PLANNED'
 * - Commit de la transaction
 * 
 * @route POST /api/assignments
 * @access Rôle 'ra' uniquement
 * 
 * @param {Object} req.body - Corps de la requête
 * @param {number} req.body.professorId - ID du professeur à affecter
 * @param {number} req.body.planningId - ID de la planification
 * 
 * @returns {Object} 201 - Affectation créée avec succès
 * @returns {Object} 400 - Payload invalide (validation Zod échouée)
 * @returns {Object} 401 - Non authentifié (token JWT manquant ou invalide)
 * @returns {Object} 403 - Non autorisé (rôle insuffisant)
 * @returns {Object} 404 - Ressource non trouvée (professeur ou planning)
 * @returns {Object} 409 - Conflit détecté (déjà affecté, conflit horaire, etc.)
 * @returns {Object} 500 - Erreur serveur (rollback exécuté)
 * 
 * @throws {ZodError} Si les données ne respectent pas le schéma
 * @throws {DatabaseError} Si une erreur SQL survient
 * @throws {ConflictError} Si un conflit métier est détecté
 * 
 * @pre L'utilisateur doit être authentifié avec rôle 'ra'
 * @pre La planification doit exister et être active
 * @pre Le professeur doit exister et être actif
 * @post Une nouvelle ligne créée dans la table assignments
 * @post Le statut de la planification passe à 'PLANNED'
 * 
 * @note Utilise une transaction PostgreSQL pour garantir l'atomicité
 * @warning Cette opération est irréversible (mais peut être annulée via DELETE)
 * 
 * @example
 * // Requête POST /api/assignments
 * {
 *   "professorId": 5,
 *   "planningId": 12
 * }
 * 
 * // Réponse 201 Created
 * {
 *   "assignmentId": 23,
 *   "professorId": 5,
 *   "planningId": 12,
 *   "createdAt": "2026-04-20T10:30:00Z"
 * }
 * 
 * // Réponse 409 Conflict (conflit horaire)
 * {
 *   "message": "Conflit détecté : Le professeur est déjà affecté sur ce créneau horaire"
 * }
 * 
 * @see checkProfessorConflict
 * @see isProfessorCompatibleWithCourse
 * @see requireRole
 * @ingroup assignment_routes
 */
```

## Commande pour régénérer la documentation

```bash
cd server
doxygen Doxyfile
```

## Vérification post-génération

Ouvrir `server/docs/doxygen/html/index.html` et vérifier :
1. Tous les groupes apparaissent dans l'onglet "Modules"
2. Chaque fonction a sa documentation complète
3. Les liens entre fonctions fonctionnent (@see)
4. Les exemples sont visibles
5. Pas de "Définition à la ligne X" (configuration Doxygen corrigée)
