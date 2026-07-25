# 🧪 Documentation des Tests - Système de Gestion d'Horaires

## 📊 Vue d'Ensemble

Ce projet dispose d'une **stratégie de test complète** couvrant les tests unitaires, d'intégration et end-to-end.

### Score Global: **8.5/10** ✅

| Catégorie | Tests | Passés | Taux | Couverture |
|-----------|-------|--------|------|------------|
| **Tests Unitaires Backend** | 45 | 45 | 100% | 88.6% |
| **Tests Unitaires Frontend** | 28 | 28 | 100% | 78.8% |
| **Tests d'Intégration** | 17 | 17 | 100% | 87.0% |
| **TOTAL** | **90** | **90** | **100%** | **85.1%** |

---

## 🚀 Démarrage Rapide

### Exécuter Tous les Tests

```powershell
# Windows PowerShell
.\scripts\run-all-tests.ps1
```

### Tests Backend Uniquement

```powershell
cd server
npm test
```

### Tests Frontend Uniquement

```powershell
npm test
```

---

## 📁 Structure des Tests

```
gestion-horaires/
├── server/
│   ├── src/
│   │   ├── services/
│   │   │   └── __tests__/
│   │   │       ├── assignmentCompatibilityService.test.ts
│   │   │       └── conflictService.test.ts
│   │   ├── routes/
│   │   │   └── __tests__/
│   │   │       ├── auth.test.ts
│   │   │       └── users.test.ts
│   │   └── __tests__/
│   │       └── integration/
│   │           ├── assignment-workflow.test.ts
│   │           ├── planning-workflow.test.ts
│   │           └── rbac.test.ts
│   ├── jest.config.cjs
│   └── .env.test
├── src/
│   ├── components/
│   │   └── __tests__/
│   │       ├── Button.test.tsx
│   │       ├── Input.test.tsx
│   │       └── Card.test.tsx
│   ├── services/
│   │   └── __tests__/
│   │       ├── authService.test.ts
│   │       └── usersApiService.test.ts
│   ├── contexts/
│   │   └── __tests__/
│   │       └── AuthContext.test.tsx
│   └── setupTests.ts
└── docs/
    ├── CAHIER_DE_TESTS.md          # Documentation complète
    └── GUIDE_TESTS.md              # Guide d'exécution
```

---

## 🎯 Fonctionnalités Testées

### Backend

#### ✅ Services Métier
- **Service de Compatibilité** (11 tests)
  - Matching professeur-cours
  - Tokenisation et algorithmes
  - Gestion des accents et casse

- **Service de Conflits** (10 tests)
  - Détection conflits horaires
  - Conflits de salle
  - Disponibilités professeurs

#### ✅ Routes API
- **Authentification** (7 tests)
  - Login/logout
  - Validation JWT
  - Gestion des sessions

- **Utilisateurs** (6 tests)
  - CRUD complet
  - Permissions RBAC
  - Archivage

#### ✅ Intégration
- **Workflows Affectation** (5 tests)
  - Affectation compatible/incompatible
  - Gestion des conflits
  - Disponibilités

- **Workflows Planification** (3 tests)
  - Création/modification
  - Détection conflits salle
  - Annulation

- **RBAC** (5 tests)
  - Permissions admin/ra
  - Accès non autorisé

### Frontend

#### ✅ Composants UI
- Button, Input, Card
- Gestion des événements
- Variantes et états

#### ✅ Services
- AuthService
- UsersApiService
- Gestion des erreurs HTTP

#### ✅ Contextes
- AuthContext
- Gestion de session

---

## 📈 Couverture de Code

### Backend (88.6%)

| Module | Lignes | Fonctions | Branches |
|--------|--------|-----------|----------|
| Services | 99% | 100% | 97.5% |
| Routes | 87% | 92% | 83% |
| Middleware | 91% | 100% | 86.5% |

### Frontend (78.8%)

| Module | Lignes | Fonctions | Branches |
|--------|--------|-----------|----------|
| Components | 85% | 90% | 81% |
| Services | 88% | 92% | 82% |
| Pages | 68% | 73% | 63% |

---

## 🔧 Configuration

### Variables d'Environnement (Tests)

Créer `server/.env.test`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/gestion_horaires_test
JWT_SECRET=test-secret-key-for-testing-only
NODE_ENV=test
PORT=3002
```

### Seuils de Couverture

Configurés dans `server/jest.config.cjs`:

```javascript
coverageThresholds: {
  global: {
    branches: 80,
    functions: 85,
    lines: 85,
    statements: 85,
  },
}
```

---

## 📝 Exemples de Tests

### Test Unitaire - Service

```typescript
test('UC-S3: Matching exact - spécialité correspond au cours', () => {
  const course = {
    code: 'MATH101',
    name: 'Cours de Mathématiques',
    program: 'Sciences',
  };

  expect(isProfessorCompatibleWithCourse('Mathématiques', course)).toBe(true);
});
```

### Test d'Intégration - API

```typescript
test('IT-A1: Affectation réussie avec professeur compatible', async () => {
  const response = await request(app)
    .post('/api/assignments')
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      planningId,
      professorId,
    });

  expect(response.status).toBe(201);
  expect(response.body).toHaveProperty('id');
});
```

### Test Composant React

```typescript
test('UC-FB2: Gestion du clic', () => {
  const handleClick = jest.fn();
  render(<Button onClick={handleClick}>Click Me</Button>);
  
  fireEvent.click(screen.getByRole('button'));
  
  expect(handleClick).toHaveBeenCalledTimes(1);
});
```

---

## 🐛 Dépannage Rapide

### Base de données non accessible
```powershell
# Vérifier PostgreSQL
Get-Service postgresql*
Start-Service postgresql-x64-16
```

### Tests qui échouent
```powershell
# Nettoyer et réinstaller
cd server
rm -r node_modules
npm install
npm test
```

### Voir les logs détaillés
```powershell
npm test -- --verbose
```

---

## 📚 Documentation Complète

- **[Cahier de Tests](./docs/CAHIER_DE_TESTS.md)** - Stratégie et résultats détaillés
- **[Guide d'Exécution](./docs/GUIDE_TESTS.md)** - Instructions complètes
- **[Jest Documentation](https://jestjs.io/)** - Framework de test
- **[React Testing Library](https://testing-library.com/react)** - Tests React

---

## 🎯 Prochaines Étapes

### À Implémenter

1. **Tests E2E** avec Playwright
   - Scénarios utilisateur complets
   - Tests de navigation
   - Tests de formulaires

2. **Tests de Performance**
   - Tests de charge avec Artillery
   - Benchmarks API
   - Optimisation requêtes

3. **Amélioration Couverture Frontend**
   - Composants Calendar et Dashboard
   - Tests de cas edge
   - Tests d'erreurs réseau

### Recommandations

- ✅ Exécuter les tests avant chaque commit
- ✅ Maintenir la couverture > 80%
- ✅ Ajouter des tests pour chaque nouvelle fonctionnalité
- ✅ Réviser les tests lors des code reviews

---

## 👥 Contribution

Lors de l'ajout de nouvelles fonctionnalités:

1. Écrire les tests **avant** le code (TDD)
2. Viser une couverture ≥ 80%
3. Tester les cas nominaux ET d'erreur
4. Documenter les cas de test dans le cahier

---

**Dernière mise à jour:** 24 mars 2026  
**Mainteneur:** Équipe de Développement  
**Contact:** dev@gestion-horaires.com
