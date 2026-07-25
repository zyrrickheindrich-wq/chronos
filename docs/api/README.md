# Documentation API

## 📋 Vue d'ensemble

La documentation du code backend est générée automatiquement avec **Doxygen** à partir des commentaires structurés présents dans le code source.

---

## 🔧 Génération de la documentation

### Prérequis

**Installer Doxygen** :

**Windows** :
```powershell
choco install doxygen.install
# ou télécharger depuis https://www.doxygen.nl/download.html
```

**macOS** :
```bash
brew install doxygen
```

**Linux** :
```bash
sudo apt-get install doxygen
```

### Commande de génération

À la racine du projet :

```bash
doxygen Doxyfile
```

### Sortie

La documentation HTML est générée dans :
```
docs/api/html/
```

---

## 📖 Consulter la documentation

### Ouvrir la documentation générée

**Windows** :
```powershell
start docs/api/html/index.html
```

**macOS** :
```bash
open docs/api/html/index.html
```

**Linux** :
```bash
xdg-open docs/api/html/index.html
```

---

## 📝 Format des commentaires

### Syntaxe JSDoc/Doxygen

Les commentaires dans le code suivent la syntaxe JSDoc pour TypeScript :

```typescript
/**
 * @brief Description courte de la fonction
 * 
 * Description détaillée expliquant le comportement,
 * les cas particuliers et les contraintes.
 * 
 * @param {Type} paramName - Description du paramètre
 * @param {Type} paramName2 - Description du second paramètre
 * @returns {Type} Description de ce qui est retourné
 * @throws {ErrorType} Conditions d'erreur
 * 
 * @example
 * const result = await maFonction(param1, param2);
 * console.log(result);
 * 
 * @see autreFunction
 */
export async function maFonction(
  paramName: Type,
  paramName2: Type
): Promise<Type> {
  // Implémentation
}
```

### Exemple concret

```typescript
/**
 * @brief Vérifie si une salle est disponible pour un créneau horaire
 * 
 * Cette fonction interroge la base de données pour détecter les conflits
 * de réservation. Elle utilise l'algorithme de détection de chevauchement :
 * (start_A < end_B) AND (start_B < end_A)
 * 
 * @param {any} client - Client de connexion PostgreSQL
 * @param {number} roomId - Identifiant unique de la salle
 * @param {TimeSlot} timeSlot - Créneau horaire à vérifier
 * @param {number} [excludePlanningId] - ID de planification à exclure (pour modification)
 * @returns {Promise<boolean>} true si conflit détecté, false sinon
 * @throws {Error} Si la connexion à la base de données échoue
 * 
 * @example
 * const hasConflict = await checkRoomConflict(client, 1, {
 *   date: '2026-03-24',
 *   startTime: '09:00',
 *   endTime: '11:00'
 * });
 * if (hasConflict) {
 *   console.log('Salle déjà occupée');
 * }
 * 
 * @see checkProfessorConflict
 * @see TimeSlot
 */
export async function checkRoomConflict(
  client: any,
  roomId: number,
  timeSlot: TimeSlot,
  excludePlanningId?: number
): Promise<boolean> {
  // Implémentation...
}
```

---

## 📂 Fichiers documentés

### Services

**Localisation** : `server/src/services/`

Fichiers principaux :
- `conflictService.ts` - Détection de conflits horaires
- `assignmentCompatibilityService.ts` - Compatibilité professeur-cours

### Routes

**Localisation** : `server/src/routes/`

Fichiers principaux :
- `auth.ts` - Authentification
- `users.ts` - Gestion des utilisateurs
- `courses.ts` - Gestion des cours
- `rooms.ts` - Gestion des salles
- `professors.ts` - Gestion des professeurs
- `plannings.ts` - Gestion des planifications
- `assignments.ts` - Affectation de professeurs

### Middleware

**Localisation** : `server/src/middleware/`

Fichiers principaux :
- `auth.ts` - Vérification JWT
- `rbac.ts` - Contrôle d'accès par rôle

---

## 🎯 Balises JSDoc utilisées

| Balise | Usage | Exemple |
|--------|-------|---------|
| `@brief` | Description courte | `@brief Crée un utilisateur` |
| `@param` | Paramètre de fonction | `@param {string} email - Email utilisateur` |
| `@returns` | Valeur de retour | `@returns {Promise<User>} Utilisateur créé` |
| `@throws` | Exceptions possibles | `@throws {ValidationError} Si email invalide` |
| `@example` | Exemple d'utilisation | `@example const user = await createUser(...)` |
| `@see` | Référence croisée | `@see deleteUser` |
| `@deprecated` | Fonction obsolète | `@deprecated Utiliser createUserV2` |
| `@since` | Version d'introduction | `@since 1.2.0` |

---

## 🔄 Mise à jour de la documentation

### Quand régénérer

La documentation doit être régénérée après :
- Ajout de nouvelles fonctions
- Modification de signatures de fonctions
- Ajout de commentaires JSDoc
- Changement de comportement

### Processus

1. Ajouter/Modifier les commentaires JSDoc dans le code
2. Exécuter `doxygen Doxyfile`
3. Vérifier la documentation générée
4. Committer les changements (code + doc générée)

---

## 📊 Configuration Doxygen

Le fichier `Doxyfile` à la racine du projet contient la configuration :

**Paramètres principaux** :
- `PROJECT_NAME` : "Gestion des Horaires"
- `INPUT` : `server/src`
- `FILE_PATTERNS` : `*.ts *.js`
- `OUTPUT_DIRECTORY` : `docs/api`
- `GENERATE_HTML` : `YES`
- `RECURSIVE` : `YES`

**Exclusions** :
- `server/src/__tests__` - Tests exclus
- `server/src/node_modules` - Dépendances exclues
- `server/dist` - Build exclu

---

## 📚 Documentation complémentaire

En plus de la documentation générée, consultez :

- **[Documentation API REST](../api.md)** - Endpoints et exemples
- **[Architecture](../technique/architecture.md)** - Vue d'ensemble du système
- **[Modèle de données](../technique/modele-donnees.md)** - Entités et relations

---

## 🐛 Dépannage

### Problème : Doxygen non trouvé

**Solution** :
```bash
# Vérifier l'installation
doxygen --version

# Réinstaller si nécessaire
choco install doxygen.install  # Windows
brew install doxygen           # macOS
sudo apt-get install doxygen   # Linux
```

### Problème : Documentation vide

**Solutions** :
1. Vérifier que les commentaires JSDoc sont présents
2. Vérifier le chemin `INPUT` dans Doxyfile
3. Vérifier les `FILE_PATTERNS`
4. Relancer la génération

### Problème : Fichiers TypeScript non reconnus

**Solution** :
Vérifier que `FILE_PATTERNS` inclut `*.ts` dans Doxyfile

---

## 📞 Support

Pour toute question sur la documentation du code :
1. Consulter ce README
2. Consulter la [documentation technique](../technique/)
3. Contacter l'équipe de développement

---

**Version** : 1.0  
**Dernière mise à jour** : Avril 2026  
**Auteur** : Équipe de développement
