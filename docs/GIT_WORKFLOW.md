# Workflow Git et GitHub - Guide de l'équipe

**Version:** 1.0  
**Dernière mise à jour:** Avril 2026

---

## Table des matières

1. [Introduction](#introduction)
2. [Configuration initiale](#configuration-initiale)
3. [Workflow quotidien](#workflow-quotidien)
4. [Gestion des branches](#gestion-des-branches)
5. [Commits et messages](#commits-et-messages)
6. [Pull Requests](#pull-requests)
7. [Résolution de conflits](#résolution-de-conflits)
8. [Bonnes pratiques](#bonnes-pratiques)
9. [Commandes utiles](#commandes-utiles)

---

## Introduction

Ce guide décrit le workflow Git/GitHub utilisé par l'équipe pour le projet de gestion d'horaires. Il est conçu pour :
- Faciliter la collaboration
- Éviter les conflits
- Maintenir un historique propre
- Garantir la qualité du code

---

## Configuration initiale

### 1. Cloner le repository

```bash
git clone https://github.com/gais06000/projet-exercice-git.git
cd projet-exercice-git
```

### 2. Configurer Git

```bash
# Configurer votre identité
git config --global user.name "Votre Nom"
git config --global user.email "votre.email@lacite.ca"

# Configurer l'éditeur par défaut
git config --global core.editor "code --wait"  # VS Code

# Activer la coloration
git config --global color.ui auto
```

### 3. Vérifier la configuration

```bash
git config --list
```

### 4. Ajouter l'accès GitHub

Si vous utilisez HTTPS, configurez un Personal Access Token :

1. GitHub → Settings → Developer settings → Personal access tokens
2. Generate new token (classic)
3. Cochez `repo` (Full control of private repositories)
4. Copiez le token
5. Utilisez-le comme mot de passe lors du push

---

## Workflow quotidien

### Cycle de travail typique

```
1. Récupérer les dernières modifications (pull)
2. Créer une branche pour votre tâche
3. Développer et commiter régulièrement
4. Pousser votre branche sur GitHub
5. Créer une Pull Request
6. Attendre la revue et merger
7. Supprimer la branche locale
```

### Commandes du cycle

```bash
# 1. Mettre à jour main
git checkout main
git pull origin main

# 2. Créer une branche
git checkout -b feature/ma-fonctionnalite

# 3. Développer
# ... faire vos modifications ...
git add .
git commit -m "feat: ajouter validation des disponibilités"

# 4. Pousser
git push origin feature/ma-fonctionnalite

# 5. Créer PR sur GitHub (interface web)

# 6. Après merge, nettoyer
git checkout main
git pull origin main
git branch -d feature/ma-fonctionnalite
```

---

## Gestion des branches

### Structure des branches

```
main (production)
  └── dev (développement)
      ├── feature/gestion-disponibilites
      ├── feature/calendrier-filtres
      ├── bugfix/conflit-horaire
      └── docs/architecture-api
```

### Règles de nommage

| Type | Préfixe | Exemple | Usage |
|------|---------|---------|-------|
| Fonctionnalité | `feature/` | `feature/gestion-disponibilites` | Nouvelle fonctionnalité |
| Correction | `bugfix/` | `bugfix/conflit-horaire` | Correction de bug |
| Documentation | `docs/` | `docs/architecture-api` | Documentation |
| Hotfix | `hotfix/` | `hotfix/securite-jwt` | Correction urgente |
| Refactoring | `refactor/` | `refactor/services-conflict` | Refactoring |
| Tests | `test/` | `test/integration-auth` | Ajout de tests |

### Créer une branche

```bash
# Depuis main (recommandé)
git checkout main
git pull origin main
git checkout -b feature/ma-fonctionnalite

# Vérifier la branche actuelle
git branch
```

### Supprimer une branche

```bash
# Supprimer localement (après merge)
git branch -d feature/ma-fonctionnalite

# Forcer la suppression (si non mergée)
git branch -D feature/ma-fonctionnalite

# Supprimer sur GitHub
git push origin --delete feature/ma-fonctionnalite
```

---

## Commits et messages

### Format des messages

Nous utilisons **Conventional Commits** :

```
<type>(<scope>): <description>

[corps optionnel]

[footer optionnel]
```

### Types de commits

| Type | Description | Exemple |
|------|-------------|---------|
| `feat` | Nouvelle fonctionnalité | `feat(api): ajouter endpoint GET /professors` |
| `fix` | Correction de bug | `fix(conflict): corriger détection chevauchement` |
| `docs` | Documentation | `docs(readme): ajouter guide installation` |
| `test` | Tests | `test(auth): ajouter tests RBAC` |
| `refactor` | Refactoring | `refactor(services): extraire logique conflits` |
| `style` | Formatage | `style(components): formater avec Prettier` |
| `chore` | Maintenance | `chore(deps): mettre à jour dependencies` |
| `perf` | Performance | `perf(db): optimiser requête planifications` |

### Exemples de bons commits

```bash
# Fonctionnalité
git commit -m "feat(planning): ajouter validation compatibilité salle-cours"

# Correction
git commit -m "fix(auth): corriger expiration token JWT après 24h"

# Documentation
git commit -m "docs(api): documenter endpoints assignments avec exemples"

# Tests
git commit -m "test(conflict): ajouter tests pour créneaux adjacents"

# Avec corps
git commit -m "feat(calendar): ajouter filtres par professeur

- Ajout du sélecteur de professeur dans la barre de filtres
- Mise à jour du calendrier en temps réel
- Ajout des tests unitaires pour le filtre

Closes PROJ-123"
```

### Exemples de mauvais commits

```bash
git commit -m "fix"  # ❌ Trop vague
git commit -m "changement"  # ❌ Pas informatif
git commit -m "WIP"  # ❌ Éviter work in progress
git commit -m "test test test"  # ❌ Non professionnel
git commit -m "AAAHHH ça marche enfin!!!"  # ❌ Non professionnel
```

### Commiter régulièrement

**✅ Bon rythme :**
- Après chaque fonctionnalité complète
- Après chaque correction de bug
- Avant de changer de contexte
- À la fin de la journée

**❌ Mauvais rythme :**
- Un seul commit géant à la fin
- Commits toutes les 5 minutes
- Commits de code non fonctionnel

---

## Pull Requests

### Créer une Pull Request

1. **Poussez votre branche**
   ```bash
   git push origin feature/ma-fonctionnalite
   ```

2. **Sur GitHub**
   - Allez sur le repository
   - Cliquez sur "Compare & pull request"
   - Remplissez le template

3. **Template de PR**

```markdown
## Description

Ajout de la fonctionnalité de gestion des disponibilités professeurs.

## Type de changement

- [x] Nouvelle fonctionnalité (feature)
- [ ] Correction de bug (bugfix)
- [ ] Documentation
- [ ] Refactoring

## User Story / Issue liée

Jira: [PROJ-123](https://jira.lacite.ca/browse/PROJ-123)

## Modifications apportées

- Ajout de l'endpoint POST /api/professors/:id/availability
- Ajout de la validation des créneaux horaires
- Mise à jour du frontend avec formulaire de disponibilités
- Ajout de 5 tests unitaires

## Tests

- [x] Tests unitaires ajoutés (5 tests)
- [x] Tests d'intégration ajoutés (2 tests)
- [x] Tests manuels effectués
- [x] Tous les tests passent (`npm test`)

## Checklist

- [x] Mon code suit les standards du projet
- [x] J'ai commenté les parties complexes
- [x] J'ai mis à jour la documentation
- [x] Aucun warning dans la console
- [x] Le build passe (`npm run build`)
- [x] J'ai testé localement

## Screenshots

![Formulaire disponibilités](./docs/screenshots/disponibilites.png)
```

### Revue de Pull Request

**En tant que reviewer :**

1. **Vérifiez le code**
   - Lisibilité et clarté
   - Respect des standards
   - Pas de code dupliqué
   - Gestion des erreurs

2. **Vérifiez les tests**
   - Tests présents et pertinents
   - Couverture suffisante
   - Tests passent

3. **Donnez un feedback constructif**
   ```markdown
   ✅ Bon feedback :
   "Cette fonction pourrait être simplifiée en utilisant Array.filter(). 
   Exemple : const active = users.filter(u => !u.is_archived);"
   
   ❌ Mauvais feedback :
   "Ce code est mauvais."
   ```

4. **Approuvez ou demandez des changements**
   - ✅ Approve : Code prêt à merger
   - 💬 Comment : Suggestions non bloquantes
   - ❌ Request changes : Modifications nécessaires

**En tant qu'auteur :**

1. **Répondez aux commentaires**
2. **Corrigez les problèmes**
3. **Poussez les corrections**
   ```bash
   git add .
   git commit -m "fix: corriger selon revue de code"
   git push origin feature/ma-fonctionnalite
   ```

### Merger une Pull Request

**Stratégies de merge :**

| Stratégie | Quand l'utiliser | Résultat |
|-----------|------------------|----------|
| **Merge commit** | Par défaut | Historique complet avec commit de merge |
| **Squash and merge** | Beaucoup de petits commits | Un seul commit dans main |
| **Rebase and merge** | Historique linéaire souhaité | Pas de commit de merge |

**Recommandation pour ce projet :** **Squash and merge**

```bash
# Après approbation, sur GitHub :
1. Cliquez sur "Squash and merge"
2. Éditez le message de commit si nécessaire
3. Confirmez le merge
4. Supprimez la branche
```

---

## Résolution de conflits

### Quand surviennent les conflits ?

- Deux personnes modifient le même fichier
- Votre branche est en retard par rapport à main
- Merge de branches divergentes

### Résoudre un conflit

#### 1. Mettre à jour votre branche

```bash
git checkout main
git pull origin main
git checkout feature/ma-fonctionnalite
git merge main
```

#### 2. Identifier les conflits

```bash
# Git affiche :
Auto-merging src/services/conflictService.ts
CONFLICT (content): Merge conflict in src/services/conflictService.ts
Automatic merge failed; fix conflicts and then commit the result.
```

#### 3. Ouvrir le fichier en conflit

```typescript
<<<<<<< HEAD (votre version)
function hasTimeOverlap(startA, endA, startB, endB) {
  return (startA < endB) && (startB < endA);
}
=======
function checkTimeOverlap(start1, end1, start2, end2) {
  return (start1 < end2) && (start2 < end1);
}
>>>>>>> main (version de main)
```

#### 4. Résoudre manuellement

Choisissez la bonne version ou combinez :

```typescript
// Version résolue
function hasTimeOverlap(startA, endA, startB, endB) {
  return (startA < endB) && (startB < endA);
}
```

#### 5. Marquer comme résolu

```bash
git add src/services/conflictService.ts
git commit -m "merge: résoudre conflit dans conflictService"
git push origin feature/ma-fonctionnalite
```

### Éviter les conflits

1. **Communiquez** avec l'équipe sur les fichiers modifiés
2. **Synchronisez** régulièrement avec main
3. **Branches courtes** : mergez rapidement
4. **Petits commits** : plus faciles à résoudre

---

## Bonnes pratiques

### ✅ À faire

- **Synchroniser souvent** avec main
  ```bash
  git checkout main && git pull origin main
  ```

- **Branches courtes** : 1-3 jours maximum
- **Commits atomiques** : une modification logique par commit
- **Messages clairs** : suivre Conventional Commits
- **Tester avant de pousser**
  ```bash
  npm test && npm run build
  ```

- **Revue de code** : toujours demander une revue
- **Nettoyer les branches** : supprimer après merge

### ❌ À éviter

- **Commiter sur main** directement
- **Gros commits** avec 50 fichiers modifiés
- **Messages vagues** : "fix", "update", "changes"
- **Pousser du code cassé**
- **Ignorer les conflits**
- **Laisser traîner des branches** mortes

---

## Commandes utiles

### Vérification de l'état

```bash
# État des fichiers
git status

# Différences non commitées
git diff

# Différences commitées
git diff --staged

# Historique des commits
git log --oneline --graph --all

# Branches locales
git branch

# Branches distantes
git branch -r
```

### Annulation

```bash
# Annuler modifications non commitées
git checkout -- fichier.ts

# Annuler tous les changements
git reset --hard HEAD

# Annuler le dernier commit (garde les modifications)
git reset --soft HEAD~1

# Annuler le dernier commit (supprime les modifications)
git reset --hard HEAD~1

# Annuler un commit spécifique (crée un nouveau commit)
git revert <commit-hash>
```

### Synchronisation

```bash
# Récupérer les changements sans merger
git fetch origin

# Récupérer et merger
git pull origin main

# Pousser une branche
git push origin feature/ma-branche

# Pousser en forçant (ATTENTION : dangereux)
git push --force origin feature/ma-branche
```

### Stash (mise de côté temporaire)

```bash
# Mettre de côté les modifications
git stash

# Lister les stash
git stash list

# Récupérer le dernier stash
git stash pop

# Récupérer un stash spécifique
git stash apply stash@{0}

# Supprimer un stash
git stash drop stash@{0}
```

### Nettoyage

```bash
# Supprimer les branches mergées
git branch --merged | grep -v "\*" | xargs -n 1 git branch -d

# Nettoyer les références distantes
git remote prune origin

# Voir les fichiers non trackés
git clean -n

# Supprimer les fichiers non trackés
git clean -f
```

---

## Scénarios courants

### Scénario 1 : Commencer une nouvelle fonctionnalité

```bash
git checkout main
git pull origin main
git checkout -b feature/nouvelle-fonctionnalite
# ... développer ...
git add .
git commit -m "feat: ajouter nouvelle fonctionnalité"
git push origin feature/nouvelle-fonctionnalite
# Créer PR sur GitHub
```

### Scénario 2 : Corriger un bug urgent

```bash
git checkout main
git pull origin main
git checkout -b hotfix/bug-critique
# ... corriger ...
git add .
git commit -m "fix: corriger bug critique de sécurité"
git push origin hotfix/bug-critique
# Créer PR avec label "urgent"
```

### Scénario 3 : Mettre à jour sa branche avec main

```bash
git checkout main
git pull origin main
git checkout feature/ma-branche
git merge main
# Résoudre conflits si nécessaire
git push origin feature/ma-branche
```

### Scénario 4 : Modifier le dernier commit

```bash
# Ajouter des fichiers oubliés
git add fichier-oublie.ts
git commit --amend --no-edit

# Modifier le message
git commit --amend -m "feat: nouveau message"

# Pousser (si déjà poussé)
git push --force origin feature/ma-branche
```

---

## Intégration avec Jira

### Lier commits à Jira

```bash
# Mentionner l'ID Jira dans le commit
git commit -m "feat(planning): ajouter validation

Implémente la validation des créneaux horaires.

PROJ-123"
```

### Lier PR à Jira

Dans la description de la PR :
```markdown
## User Story

Jira: [PROJ-123](https://jira.lacite.ca/browse/PROJ-123)
```

---

## Ressources

### Documentation officielle

- [Git Documentation](https://git-scm.com/doc)
- [GitHub Guides](https://guides.github.com/)
- [Conventional Commits](https://www.conventionalcommits.org/)

### Outils recommandés

- **GitKraken** : Interface graphique Git
- **VS Code Git** : Extension Git intégrée
- **GitHub Desktop** : Client GitHub officiel

### Aide

**Problème avec Git ?**
1. Consultez ce guide
2. Demandez à l'équipe sur Slack
3. Consultez Stack Overflow

---

## Aide-mémoire rapide

```bash
# Configuration
git config --global user.name "Nom"
git config --global user.email "email@lacite.ca"

# Cycle de base
git checkout main
git pull origin main
git checkout -b feature/nom
# ... développer ...
git add .
git commit -m "feat: description"
git push origin feature/nom

# Synchronisation
git checkout main
git pull origin main
git checkout feature/nom
git merge main

# Nettoyage
git checkout main
git branch -d feature/nom
git push origin --delete feature/nom
```

---

**Document maintenu par l'équipe de développement**  
**Dernière révision :** Avril 2026  
**Questions ?** Contactez l'équipe sur Slack #git-help
