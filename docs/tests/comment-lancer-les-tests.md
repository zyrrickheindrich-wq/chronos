# 🧪 Guide d'Exécution des Tests

## 📋 Table des matières

1. [Prérequis](#prérequis)
2. [Tests Backend](#tests-backend)
3. [Tests Frontend](#tests-frontend)
4. [Résultats et Rapports](#résultats-et-rapports)
5. [Dépannage](#dépannage)

---

## Prérequis

### Logiciels requis
- **Node.js** : Version 18 ou supérieure
- **npm** : Version 9 ou supérieure
- **PostgreSQL** : Version 15 ou supérieure (pour tests backend)

### Installation des dépendances

#### Backend
```bash
cd server
npm install
```

#### Frontend
```bash
cd src
npm install
```

---

## Tests Backend

### Localisation
Les tests backend se trouvent dans : `server/src/`

### Commandes disponibles

#### 1. Exécuter tous les tests
```bash
cd server
npm test
```

#### 2. Tests unitaires uniquement
```bash
cd server
npm run test:unit
```

#### 3. Tests d'intégration uniquement
```bash
cd server
npm run test:integration
```

#### 4. Tests avec couverture de code
```bash
cd server
npm run test:coverage
```

#### 5. Mode watch (développement)
```bash
cd server
npm run test:watch
```

### Configuration de la base de données de test

Avant de lancer les tests d'intégration, assurez-vous que PostgreSQL est démarré et configuré :

```bash
# Variables d'environnement (optionnel)
export TEST_DB_HOST=localhost
export TEST_DB_PORT=5432
export TEST_DB_NAME=gestion_horaires_test
export TEST_DB_USER=postgres
export TEST_DB_PASSWORD=postgres
```

### Types de tests backend

| Type | Fichiers | Description |
|------|----------|-------------|
| **Services** | `services/__tests__/*.test.ts` | Tests unitaires des services |
| **Routes** | `routes/__tests__/*.test.ts` | Tests des endpoints API |
| **Intégration** | `__tests__/integration/*.test.ts` | Tests de workflows complets |

---

## Tests Frontend

### Localisation
Les tests frontend se trouvent dans : `src/`

### Commandes disponibles

#### 1. Exécuter tous les tests
```bash
npm test
```

#### 2. Tests avec couverture
```bash
npm test -- --coverage --watchAll=false
```

#### 3. Mode interactif
```bash
npm test -- --watch
```

#### 4. Tests spécifiques
```bash
# Tester un fichier spécifique
npm test -- Button.test.tsx

# Tester un pattern
npm test -- --testPathPattern=components
```

### Types de tests frontend

| Type | Fichiers | Description |
|------|----------|-------------|
| **Composants** | `components/__tests__/*.test.tsx` | Tests des composants React |
| **Contextes** | `contexts/__tests__/*.test.tsx` | Tests des contextes (Auth, etc.) |
| **Services** | `services/__tests__/*.test.ts` | Tests des services API |

---

## Résultats et Rapports

### Sortie console

Les tests affichent :
- ✅ Tests réussis (en vert)
- ❌ Tests échoués (en rouge)
- ⏭️ Tests ignorés (en jaune)

### Rapport de couverture

#### Backend
```bash
cd server
npm run test:coverage

# Ouvrir le rapport HTML
start coverage/lcov-report/index.html
```

#### Frontend
```bash
npm test -- --coverage --watchAll=false

# Ouvrir le rapport HTML
start coverage/lcov-report/index.html
```

### Exemple de sortie

```
PASS  src/services/__tests__/conflictService.test.ts
  conflictService
    checkProfessorConflict
      ✓ UC-C1: Détecte conflit professeur - chevauchement début (45ms)
      ✓ UC-C2: Détecte conflit professeur - chevauchement fin (38ms)
      ✓ UC-C3: Détecte conflit professeur - inclusion complète (42ms)
      ✓ UC-C4: Pas de conflit - créneaux consécutifs (35ms)

Test Suites: 1 passed, 1 total
Tests:       10 passed, 10 total
Snapshots:   0 total
Time:        3.456 s
```

---

## Dépannage

### Problème : Tests backend échouent avec erreur de connexion DB

**Solution :**
```bash
# Vérifier que PostgreSQL est démarré
pg_isready

# Créer la base de test si elle n'existe pas
createdb gestion_horaires_test

# Vérifier les variables d'environnement
echo $DATABASE_URL
```

### Problème : "Cannot find module" lors des tests

**Solution :**
```bash
# Réinstaller les dépendances
cd server
rm -rf node_modules package-lock.json
npm install

# Ou pour le frontend
cd src
rm -rf node_modules package-lock.json
npm install
```

### Problème : Tests très lents

**Solution :**
```bash
# Exécuter uniquement les tests modifiés
npm test -- --onlyChanged

# Ou limiter les workers
npm test -- --maxWorkers=2
```

### Problème : Erreur "Port already in use"

**Solution :**
```bash
# Arrêter tous les processus Node
# Windows
taskkill /F /IM node.exe

# Linux/Mac
killall node
```

---

## 📊 Objectifs de Couverture

| Métrique | Objectif | Critique |
|----------|----------|----------|
| Statements | ≥ 70% | ≥ 50% |
| Branches | ≥ 70% | ≥ 50% |
| Functions | ≥ 70% | ≥ 50% |
| Lines | ≥ 70% | ≥ 50% |

---

## 🎯 Tests Principaux à Exécuter pour la Présentation

### Tests de compatibilité
```bash
cd server
npm test -- assignmentCompatibilityService.test.ts
```

### Tests de conflits
```bash
cd server
npm test -- conflictService.test.ts
```

### Tests RBAC
```bash
cd server
npm test -- rbac.test.ts
```

### Tous les tests avec rapport
```bash
cd server
npm run test:coverage
```

---

## 📝 Notes Importantes

1. **Base de données de test** : Les tests d'intégration utilisent une base de données séparée pour éviter de modifier les données de production.

2. **Isolation des tests** : Chaque test est isolé et nettoie ses données après exécution.

3. **Mode watch** : Utile pendant le développement, relance automatiquement les tests modifiés.

4. **CI/CD** : Les tests sont automatiquement exécutés lors des commits via GitHub Actions.

---

**Dernière mise à jour :** 31 mars 2026
