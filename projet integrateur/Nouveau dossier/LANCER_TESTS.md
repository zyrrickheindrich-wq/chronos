# 🧪 Comment Lancer les Tests

## Tests Backend - Version Simplifiée (Recommandé)

### Emplacement
```
server/src/services/__tests__/           (Tests unitaires)
server/src/__tests__/integration/        (Tests d'intégration)
```

### Commande Principale pour la Présentation

```bash
# Se placer dans le dossier server
cd server

# Lancer les 15 tests simplifiés (10 unitaires + 5 intégration)
npm test -- assignmentCompatibilityService.simplified.test.ts conflictService.simplified.test.ts auth.simplified.test.ts rbac.simplified.test.ts
```

**Résultat attendu :**
```
Test Suites: 4 passed, 4 total
Tests:       15 passed, 15 total
Time:        ~9 seconds
```

---

## Tests par Catégorie

### 1. Tests Unitaires - Compatibilité (5 tests)
```bash
cd server
npm test -- assignmentCompatibilityService.simplified.test.ts
```

### 2. Tests Unitaires - Conflits (5 tests)
```bash
cd server
npm test -- conflictService.simplified.test.ts
```

### 3. Tests d'Intégration - Authentification (3 tests)
```bash
cd server
npm test -- auth.simplified.test.ts
```

### 4. Tests d'Intégration - RBAC (2 tests)
```bash
cd server
npm test -- rbac.simplified.test.ts
```

### 5. Tests Unitaires Uniquement (10 tests)
```bash
cd server
npm test -- assignmentCompatibilityService.simplified.test.ts conflictService.simplified.test.ts
```

### 6. Tests d'Intégration Uniquement (5 tests)
```bash
cd server
npm test -- auth.simplified.test.ts rbac.simplified.test.ts
```

---

## ⚠️ Important

**Syntaxe correcte :** Il faut un ESPACE entre `test` et `--`

❌ **MAUVAIS :**
```bash
npm test-- auth.simplified.test.ts
```

✅ **BON :**
```bash
npm test -- auth.simplified.test.ts
```

---

## Détail des 15 Tests

### Tests Unitaires (10)
- **UC-S1** : Professeur sans spécialité
- **UC-S3** : Matching exact
- **UC-S5** : Incompatibilité
- **UC-S6** : Insensibilité casse
- **UC-S7** : Gestion accents
- **UC-C1** : Conflit professeur
- **UC-C4** : Créneaux consécutifs
- **UC-C7** : Conflit salle
- **UC-C8** : Vérification disponibilités
- **UC-C10** : Professeur disponible

### Tests d'Intégration (5)
- **IT-A1** : Login réussi
- **IT-A2** : Login échoué
- **IT-A3** : Récupération profil
- **IT-R1** : Accès refusé sans auth
- **IT-R2** : Admin authentifié

---

## Prérequis

Assurez-vous que :
- PostgreSQL est démarré
- La base de données `gestion_horaires` existe
- Les dépendances sont installées : `npm install`

---

## Documentation Associée

- `PRESENTATION_15_TESTS.md` - Guide de présentation complet
- `TESTS_LATEX.tex` - Document LaTeX professionnel
- `TESTS_SIMPLIFIES.md` - Détails de chaque test
