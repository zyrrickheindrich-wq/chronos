# 📋 Liste des Fichiers à Documenter en Détail

## Progression de la Documentation

### ✅ Fichiers déjà documentés (exemples créés)
- [x] `middleware/rbac.ts` → `middleware/rbac_documented.ts`
- [x] `services/conflictService.ts` → `services/conflictService_documented.ts`

### 📁 Fichiers à documenter (par priorité)

#### 🔴 Haute Priorité (Services métier critiques)
1. **services/assignmentCompatibilityService.ts**
   - [ ] Fonction `isProfessorCompatibleWithCourse()`
   - [ ] Fonction `getProfessorSpecialties()`
   - [ ] Fonction `getCourseSpecialties()`

2. **routes/auth.ts**
   - [ ] Route POST `/auth/login` (complet avec validation, bcrypt, JWT)
   - [ ] Route GET `/auth/me`
   - [ ] Schéma Zod `LoginSchema`

3. **routes/assignments.ts**
   - [ ] Route GET `/` (liste avec jointures)
   - [ ] Route POST `/` (création avec validations multiples)
   - [ ] Route DELETE `/:id` (suppression)
   - [ ] Fonction utilitaire `toInt()`

4. **routes/plannings.ts**
   - [ ] Route GET `/` (liste avec filtres)
   - [ ] Route POST `/` (création avec détection conflit salle)
   - [ ] Route PUT `/:id` (modification)
   - [ ] Route PATCH `/:id/cancel` (annulation)
   - [ ] Route DELETE `/:id` (suppression)

#### 🟠 Moyenne Priorité (Autres routes)
5. **routes/courses.ts**
   - [ ] Route GET `/`
   - [ ] Route POST `/`
   - [ ] Route PUT `/:id`
   - [ ] Route DELETE `/:id`

6. **routes/professors.ts**
   - [ ] Route GET `/`
   - [ ] Route GET `/:id/availabilities`
   - [ ] Route POST `/`
   - [ ] Route PUT `/:id`
   - [ ] Route DELETE `/:id`

7. **routes/rooms.ts**
   - [ ] Toutes les routes CRUD

8. **routes/users.ts**
   - [ ] Route GET `/`
   - [ ] Route POST `/`
   - [ ] Route PUT `/:id`
   - [ ] Route PATCH `/:id/archive`

9. **middleware/auth.ts**
   - [ ] Fonction `signToken()` (déjà partiellement documenté, à compléter)
   - [ ] Fonction `requireAuth()` (déjà partiellement documenté, à compléter)
   - [ ] Type `AuthUser`
   - [ ] Type `AuthRole`

#### 🟡 Basse Priorité (Utilitaires et config)
10. **db.ts**
    - [ ] Configuration pool PostgreSQL
    - [ ] Fonction de connexion

11. **env.ts**
    - [ ] Schéma Zod de validation env
    - [ ] Export env validé

12. **utils/statusMapping.ts**
    - [ ] Fonctions de conversion de statuts

13. **routes/health.ts**
    - [ ] Route GET `/health`

## Format de Documentation Requis

Pour chaque fonction/route, inclure :

```typescript
/**
 * @brief [Description courte]
 * 
 * @description
 * [Description longue détaillée]
 * 
 * [Algorithme étape par étape]
 * 1. Étape 1
 * 2. Étape 2
 * 3. Étape 3
 * 
 * @param {Type} nom - [Description]
 * @returns {Type} - [Description valeur retour]
 * @throws - [Conditions d'erreur]
 * 
 * @pre [Préconditions]
 * @post [Postconditions]
 * 
 * @note [Notes importantes]
 * @warning [Avertissements]
 * 
 * @example
 * // Exemple d'utilisation
 * const result = maFonction(param);
 * 
 * @see [Références croisées]
 * @ingroup [Groupe Doxygen]
 */
```

## Comment Utiliser les Exemples

1. Ouvrir `middleware/rbac_documented.ts` pour voir le format attendu
2. Copier la structure des commentaires JSDoc
3. Adapter au fichier cible
4. Remplacer l'ancien fichier par la version documentée
5. Régénérer Doxygen : `cd server && doxygen Doxyfile`
6. Vérifier dans `docs/doxygen/html/` que la doc apparaît

## Commandes Utiles

```bash
# Régénérer la documentation
cd server
doxygen Doxyfile

# Ouvrir la documentation
start docs/doxygen/html/index.html

# Vérifier qu'un groupe existe
# Aller dans Modules > assignment_routes (par exemple)
```

## Tips pour Documentation Efficace

1. **Commencer par les fonctions complexes** (celles avec beaucoup de logique)
2. **Documenter les params et return** pour toutes les fonctions exportées
3. **Ajouter @example** pour les fonctions utilisées fréquemment
4. **Utiliser @see** pour lier les fonctions connexes
5. **Grouper par @ingroup** pour l'organisation Doxygen
6. **Vérifier après génération** que tout s'affiche correctement

## Temps Estimé

- Fichier simple (1-2 fonctions) : 15-20 min
- Fichier moyen (3-5 routes) : 30-45 min
- Fichier complexe (routes avec validations multiples) : 45-60 min

**Total estimé** : 8-12 heures pour tout documenter en détail

## Recommandation

Prioriser dans cet ordre :
1. **services/** - Logique métier (important pour la compréhension)
2. **routes/** - API endpoints (important pour l'utilisation)
3. **middleware/** - Sécurité (important pour la maintenance)
4. **utils/** - Fonctions helper (moins critique)
