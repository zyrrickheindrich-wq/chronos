# 📋 Liste Complète des Tests - Gestion des Horaires

## 1. Tests de Compatibilité d'Affectation
**Fichier:** `server/src/services/__tests__/assignmentCompatibilityService.test.ts`

### Tests de base
- **UC-S1:** Professeur sans spécialité devrait être compatible avec tout cours
- **UC-S2:** Cours sans contexte devrait être compatible avec tout professeur
- **UC-S3:** Matching exact - spécialité correspond exactement au nom du cours
- **UC-S4:** Matching partiel - spécialité correspond au code du cours
- **UC-S5:** Pas de matching - spécialité ne correspond pas au cours

### Tests avancés
- **UC-S6:** Insensibilité à la casse
- **UC-S7:** Gestion des accents français
- **UC-S8:** Tokens multiples - plusieurs mots-clés dans la spécialité

### Cas limites
- Tokens trop courts (< 3 caractères) sont ignorés
- Caractères spéciaux et ponctuation
- Matching sur le programme uniquement

---

## 2. Tests de Détection de Conflits
**Fichier:** `server/src/services/__tests__/conflictService.test.ts`

### Conflits de professeurs
- **UC-C1:** Détecte conflit professeur - chevauchement début
- **UC-C2:** Détecte conflit professeur - chevauchement fin
- **UC-C3:** Détecte conflit professeur - inclusion complète
- **UC-C4:** Pas de conflit - créneaux consécutifs
- **UC-C5:** Pas de conflit - dates différentes
- **UC-C6:** Exclusion planning - modification sans conflit avec soi-même

### Conflits de salles
- **UC-C7:** Détecte conflit salle - chevauchement horaire
- Pas de conflit salle - planning annulé ignoré

### Disponibilités des professeurs
- **UC-C8:** Professeur a des disponibilités définies
- **UC-C9:** Professeur sans disponibilités définies
- **UC-C10:** Professeur disponible pour le créneau
- Professeur non disponible - hors créneau

---

## 3. Tests d'Intégration RBAC
**Fichier:** `server/src/__tests__/integration/rbac.test.ts`

### Permissions administrateur
- **IT-R1:** Admin peut créer un utilisateur

### Permissions RA (Responsable Académique)
- **IT-R2:** RA ne peut pas créer un utilisateur
- **IT-R3:** RA peut créer un cours

---

## 4. Tests de Workflow de Planification
**Fichier:** `server/src/__tests__/integration/planning-workflow.test.ts`

- Création de planification complète
- Détection de conflits de salles
- Validation des contraintes temporelles
- Annulation et réactivation de planifications

---

## 5. Tests de Workflow d'Affectation
**Fichier:** `server/src/__tests__/integration/assignment-workflow.test.ts`

- Affectation de professeur à une planification
- Vérification de compatibilité professeur/cours
- Détection de conflits de professeurs
- Retrait d'affectation

---

## 6. Tests d'Authentification
**Fichier:** `server/src/routes/__tests__/auth.test.ts`

- Login avec identifiants valides
- Login avec identifiants invalides
- Génération de token JWT
- Validation du token
- Logout

---

## 7. Tests de Gestion des Utilisateurs
**Fichier:** `server/src/routes/__tests__/users.test.ts`

- Création d'utilisateur
- Modification d'utilisateur
- Suppression d'utilisateur
- Liste des utilisateurs
- Permissions par rôle

---

## 8. Tests de Composants Frontend
**Fichier:** `src/components/__tests__/`

### Button.test.tsx
- Rendu avec texte
- Appel onClick au clic
- État désactivé

### Input.test.tsx
- Rendu avec label
- Validation des valeurs
- États d'erreur

### Card.test.tsx
- Rendu du contenu
- Styles conditionnels

---

## 9. Tests de Contexte Frontend
**Fichier:** `src/contexts/__tests__/AuthContext.test.tsx`

- État initial non authentifié
- Login réussi
- Logout
- Persistance du token

---

## 10. Tests de Services Frontend
**Fichier:** `src/services/__tests__/`

### authService.test.ts
- Appel API de login
- Gestion des erreurs
- Stockage du token

### usersApiService.test.ts
- Récupération des utilisateurs
- Création d'utilisateur
- Mise à jour d'utilisateur

---

## 📊 Statistiques Globales

| Catégorie | Nombre de tests |
|-----------|-----------------|
| Compatibilité d'affectation | 11 |
| Détection de conflits | 10 |
| RBAC | 3 |
| Workflows | 8 |
| Authentification | 5 |
| Gestion utilisateurs | 5 |
| Composants React | 7 |
| Contextes | 4 |
| Services API | 6 |
| **TOTAL** | **59** |

---

## 🚀 Comment Lancer les Tests

### Tests Backend
```bash
cd server

# Tous les tests
npm test

# Tests de compatibilité
npm test -- assignmentCompatibilityService.test.ts

# Tests de conflits
npm test -- conflictService.test.ts

# Tests RBAC
npm test -- rbac.test.ts

# Avec couverture
npm run test:coverage
```

### Tests Frontend
```bash
# Tous les tests
npm test

# Avec couverture
npm test -- --coverage --watchAll=false
```

---

## 📁 Emplacements des Fichiers

### Backend
```
server/src/
├── __tests__/integration/
│   ├── rbac.test.ts
│   ├── planning-workflow.test.ts
│   └── assignment-workflow.test.ts
├── services/__tests__/
│   ├── conflictService.test.ts
│   └── assignmentCompatibilityService.test.ts
└── routes/__tests__/
    ├── auth.test.ts
    └── users.test.ts
```

### Frontend
```
src/
├── components/__tests__/
│   ├── Button.test.tsx
│   ├── Input.test.tsx
│   └── Card.test.tsx
├── contexts/__tests__/
│   └── AuthContext.test.tsx
└── services/__tests__/
    ├── authService.test.ts
    └── usersApiService.test.ts
```

---

**Dernière mise à jour :** 31 mars 2026
