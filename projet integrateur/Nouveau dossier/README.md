# Gestion des Horaires — Collège La Cité (ITAC)

## Objectif général

Développer une application web permettant de planifier des cours académiques tout en :

- Empêchant automatiquement les conflits d’horaires (salles et professeurs)
- Garantissant la cohérence des données
- Offrant une visualisation claire via un calendrier
- Respectant un système de rôles (RBAC)

Le système doit être fiable, prévisible et orienté règles métier (la logique métier prime sur le visuel).

## Architecture technique

### 🏗️ Vue d'ensemble

Le projet suit une architecture **client-serveur** avec séparation claire des responsabilités :

```
┌─────────────────┐    HTTP/REST API    ┌─────────────────┐    SQL    ┌─────────────────┐
│   Frontend      │ ◄─────────────────► │    Backend      │ ◄─────────► │  PostgreSQL     │
│   (React)       │                     │   (Express)     │           │   Database      │
│                 │                     │                 │           │                 │
│ • UI/UX         │                     │ • Logique métier│           │ • Données       │
│ • États         │                     │ • Validation    │           │ • Contraintes   │
│ • Routage       │                     │ • Sécurité      │           │ • Transactions  │
│ • Calendrier    │                     │ • API REST      │           │                 │
└─────────────────┘                     └─────────────────┘           └─────────────────┘
```

### 🎨 Frontend (React + TypeScript)

**Technologies principales**
- **React 18** : Composants fonctionnels avec hooks
- **TypeScript** : Typage strict pour la fiabilité
- **React Router** : Routage client avec routes protégées
- **TailwindCSS** : Styling utilitaire moderne
- **FullCalendar** : Composant calendrier interactif

**Structure des composants**
```
src/
├── components/          # Composants réutilisables
│   ├── Layout.tsx      # Structure principale
│   ├── Button.tsx      # Bouton générique
│   ├── Card.tsx        # Carte générique
│   └── ProtectedRoute.tsx # Route protégée
├── pages/              # Pages principales
│   ├── Dashboard.tsx   # Tableau de bord
│   ├── Plannings.tsx   # Gestion planifications
│   ├── Calendar.tsx    # Vue calendrier
│   └── ...
├── contexts/           # Contextes React
│   └── AuthContext.tsx # Gestion état auth
├── services/           # Services frontend
│   ├── authService.ts  # API authentification
│   └── api.ts         # Client HTTP
└── utils/              # Utilitaires
    └── apiMappings.ts  # Transformations données
```

**Principes de conception**
- **State management** : Context API pour l'authentification
- **Données immuables** : Respect des principes React
- **Components as functions** : Hooks et composition
- **Type safety** : TypeScript strict mode

### ⚙️ Backend (Node.js + Express + TypeScript)

**Technologies principales**
- **Express.js** : Framework web REST API
- **TypeScript** : Typage strict et sécurité
- **PostgreSQL** : Base de données relationnelle
- **JWT** : Authentification stateless
- **Zod** : Validation des entrées
- **bcryptjs** : Hashage mots de passe

**Architecture en couches**
```
server/src/
├── routes/             # Contrôleurs API
│   ├── auth.ts        # /api/auth
│   ├── plannings.ts   # /api/plannings
│   ├── assignments.ts # /api/assignments
│   └── ...
├── services/           # Logique métier (NOUVEAU)
│   ├── conflictService.ts      # Gestion conflits
│   └── assignmentCompatibilityService.ts # Compatibilité
├── middleware/         # Middleware Express
│   ├── auth.ts        # JWT authentication
│   └── rbac.ts        # Contrôle d'accès
├── utils/              # Utilitaires
│   └── statusMapping.ts # Transformations statuts
└── db.ts               # Connexion base de données
```

**Principes de conception**
- **Séparation des concerns** : Logique métier extraite des routes
- **Validation stricte** : Zod schemas pour toutes les entrées
- **Sécurité multi-niveaux** : Auth + RBAC + Validation
- **Transactions ACID** : Cohérence des données garantie

### 🗄️ Base de données (PostgreSQL)

**Structure des tables principales**
```sql
users          # Utilisateurs et rôles
├── id (PK)
├── email (UNIQUE)
├── role ('admin'|'ra')
└── is_archived

professors     # Professeurs
├── id (PK)
├── specialty
└── availability (JSON)

courses        # Cours
├── id (PK)
├── code (UNIQUE)
├── required_room_type
└── is_archived

rooms          # Salles
├── id (PK)
├── type ('classe'|'labo')
└── capacity

plannings      # Planifications (cœur du système)
├── id (PK)
├── course_id (FK)
├── room_id (FK)
├── status ('planned'|'cancelled'|'needs_correction')
└── created_by (FK users)

assignments    # Affectations professeur-planification
├── id (PK)
├── planning_id (FK UNIQUE)
├── professor_id (FK)
└── assigned_at
```

**Contraintes et règles**
- **Foreign Keys** : Intégrité référentielle avec RESTRICT
- **Soft Delete** : `is_archived` au lieu de DELETE CASCADE
- **Index** : Optimisation des requêtes de conflit
- **Transactions** : Atomicité des opérations complexes

### 🔄 Flux de données typique

**1. Création d'une planification**
```
UI (React) → POST /api/plannings → Express Route → Service Layer → PostgreSQL
                                           ↓
Validation ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ←
                                           ↓
Réponse 201 ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ←
```

**2. Détection de conflit**
```
Service Layer → checkRoomConflict() → Requête SQL optimisée → Boolean
Service Layer → checkProfessorConflict() → Requête SQL optimisée → Boolean
```

**3. Authentification**
```
UI → POST /api/auth/login → bcrypt.compare() → JWT.sign() → Réponse token
```

### 🎯 Logique métier côté serveur

**Pourquoi la logique métier est-elle côté serveur ?**

1. **Sécurité** : Les règles métier ne peuvent être contournées
2. **Cohérence** : Single source of truth pour les validations
3. **Performance** : Requêtes SQL optimisées directement en base
4. **Maintenabilité** : Logique centralisée et testable

**Exemples de règles métier critiques**
- **Anti-conflit** : `(startA < endB) AND (startB < endA)`
- **Compatibilité** : Spécialité professeur ↔ Contexte cours
- **Archivage contrôlé** : Validation des dépendances avant suppression
- **RBAC** : Vérification des permissions sur chaque action

### 🚀 Déploiement et scalabilité

**Architecture scalable**
- **Stateless backend** : Facilement horizontalement scalable
- **Database pool** : Connexions PostgreSQL optimisées
- **Static assets** : Frontend servi séparément en production
- **API REST** : Interface claire pour futurs clients (mobile, etc.)

## RBAC (Rôles)

### Administrateur

- Gère les utilisateurs
- Attribue les rôles

### Responsable Administratif (RA)

Gère :

- Cours
- Salles
- Professeurs
- Planifications
- Affectations

Règle : le RA ne peut pas gérer les utilisateurs.

Chaque action doit être vérifiée côté serveur.

## Entités principales

### Cours

- id
- nom
- code (unique)
- durée
- typeSalleRequis
- is_archived

### Salle

- id
- nom
- type
- capacité
- is_archived

### Professeur

- id
- prénom
- nom
- spécialité
- is_archived

### Planification (cœur du système)

- id
- course_id
- room_id
- date
- heureDebut
- heureFin
- status (PLANNED / CANCELLED / TO_FIX)
- created_at
- created_by

### Affectation

- id
- planification_id
- professor_id

### Disponibilités Professeur

- professor_id
- date
- heureDebut
- heureFin

## Règles métier critiques

### 1) Anti-conflit salle (même salle, même date)

Un conflit existe si :

```
(startA < endB) AND (startB < endA)
```

Même date + même salle → refus.

### 2) Anti-conflit professeur (même professeur, même date)

Même règle de chevauchement :

```
(startA < endB) AND (startB < endA)
```

Même date + même professeur → refus.

### 3) Compatibilité salle / cours

Le type de salle doit correspondre au type requis du cours.

### 4) Compatibilité professeur / cours

La spécialité du professeur doit être compatible avec le cours.

### 5) Suppression contrôlée

- Impossible de supprimer une salle si utilisée dans une planification future
- Impossible de supprimer un professeur s’il est affecté
- On archive au lieu de supprimer
- Pas de ON DELETE CASCADE

## Fonctionnalités MVP

- CRUD Cours
- CRUD Salles
- CRUD Professeurs
- Création planification avec validation serveur
- Affectation professeur avec validation serveur
- Vue calendrier filtrable
- Blocage des conflits avant enregistrement
- Soft delete
- Vérification RBAC sur chaque route

## Hors périmètre (Phase 2)

- Optimisation automatique globale d’emploi du temps
- Notifications email
- Gestion des étudiants
- Multi-campus

## Priorité absolue (invariants)

- Zéro double réservation de salle
- Zéro double affectation professeur
- Cohérence permanente du calendrier
- La logique métier côté serveur est plus importante que l’UI

## Démarrage

### Prérequis

- **Node.js** (v18 ou supérieur)
- **PostgreSQL** (v13 ou supérieur)
- **npm** ou **yarn**

---

## 🖥️ Frontend (React)

### Installer les dépendances

```bash
npm install
```

### Lancer le serveur de développement

```bash
npm start
```

Le frontend sera disponible sur **http://localhost:3000**

### Build pour production

```bash
npm run build
```

---

## 🔧 Backend (Node.js + Express)

### Installation des dépendances

```bash
cd server
npm install
```

### Configuration des variables d'environnement

Créer un fichier `.env` dans le dossier `server/` :

```env
# Base de données PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=gestion_horaires
DB_USER=postgres
DB_PASSWORD=votre_mot_de_passe

# JWT Secret (générer une clé secrète forte)
JWT_SECRET=votre_clé_secrète_jwt_super_longue_et_sécurisée

# Port du serveur backend
PORT=3000

# Environment
NODE_ENV=development
```

### Lancer le serveur backend

```bash
cd server
npm run dev
```

Le backend sera disponible sur **http://localhost:3000/api**

### Build pour production

```bash
cd server
npm run build
npm start
```

---

## 🗄️ Base de données

### Initialiser la base de données

```bash
# Créer la base de données
createdb gestion_horaires

# Exécuter les migrations (depuis le dossier server)
npm run migrate
```

### Structure des tables

Les migrations sont situées dans `server/migrations/` :
- `001_init.sql` : Structure initiale des tables
- `003_add_created_by_column.sql` : Ajout du suivi de création
- `005_professors_specialty_not_null.sql` : Contrainte sur spécialité
- `legacy/` : Anciennes migrations de développement

---

## 🧪 Lancement des tests

### Tests Backend

```bash
cd server
npm test
```

### Tests avec couverture

```bash
cd server
npm run test:coverage
```

### Tests d'intégration

```bash
cd server
npm run test:integration
```

### Tests unitaires

```bash
cd server
npm run test:unit
```

---

## 🚀 Lancement complet (développement)

### Terminal 1 : Backend

```bash
cd server
npm run dev
```

### Terminal 2 : Frontend

```bash
npm start
```

### Accès à l'application

- **Frontend** : http://localhost:3000
- **Backend API** : http://localhost:3000/api
- **Health Check** : http://localhost:3000/api/health

---

## 📝 Scripts utiles

### Backend

```bash
npm run dev          # Développement avec hot-reload
npm run build        # Build TypeScript
npm start            # Production
npm test             # Tous les tests
npm run migrate      # Exécuter les migrations
npm run seed         # Peupler la base de données (démo)
```

### Frontend

```bash
npm start            # Développement
npm run build        # Build production
npm test             # Tests frontend
npm run lint         # Linting ESLint
```

---

## 🏗️ Architecture du système

### Vue d'ensemble

Le projet suit une architecture **client-serveur** avec séparation claire des responsabilités :

```
┌─────────────────┐    HTTP/REST API    ┌─────────────────┐    SQL    ┌─────────────────┐
│   Frontend      │ ◄─────────────────► │    Backend      │ ◄─────────► │  PostgreSQL     │
│   (React)       │                     │   (Express)     │           │   Database      │
│                 │                     │                 │           │                 │
│ • UI/UX         │                     │ • Logique métier│           │ • Données       │
│ • États         │                     │ • Validation    │           │ • Contraintes   │
│ • Routage       │                     │ • Sécurité      │           │ • Transactions  │
│ • Calendrier    │                     │ • API REST      │           │                 │
└─────────────────┘                     └─────────────────┘           └─────────────────┘
```

### Frontend : React + FullCalendar

- **React 18** : Composants fonctionnels avec hooks et TypeScript
- **FullCalendar** : Composant calendrier interactif (vue jour/semaine/mois)
- **React Router** : Routage client avec routes protégées par authentification
- **TailwindCSS** : Framework CSS utilitaire pour le design
- **Context API** : Gestion de l'état d'authentification

**Responsabilités** :
- Interface utilisateur et expérience
- Gestion des états locaux
- Affichage des données en calendrier et tableaux
- Interaction utilisateur (création, modification, suppression)

### Backend : Node.js + Express

- **Express.js** : Framework REST API avec TypeScript
- **Logique métier** : Règles de validation, détection de conflits, compatibilité
- **Validation** : Zod schemas pour toutes les entrées API
- **RBAC** : Contrôle d'accès basé sur les rôles (admin/ra)
- **JWT** : Authentification stateless avec tokens

**Responsabilités** :
- Logique métier centrale (anti-conflit, compatibilité, validation)
- Sécurité et authentification
- Persistance des données
- API REST pour le frontend

### Base de données : PostgreSQL

- **Contraintes relationnelles** : Foreign keys avec RESTRICT
- **Transactions ACID** : Cohérence des données garantie
- **Soft delete** : Archivage au lieu de suppression destructive
- **Index optimisés** : Performance des requêtes de conflit

**Règles de cohérence** :
- Une planification ne peut avoir qu'un seul professeur
- Pas de double réservation de salle sur un même créneau
- Pas de double affectation professeur sur un même créneau

### Séparation Frontend/Backend

**Avantages de cette séparation** :
- **Sécurité** : La logique métier côté serveur ne peut être contournée
- **Cohérence** : Single source of truth pour les validations
- **Performance** : Requêtes SQL optimisées directement en base
- **Maintenabilité** : Logique centralisée et testable
- **Scalabilité** : Backend stateless facilement scalable

**Validation côté serveur** :
- Toutes les règles métier sont implémentées côté serveur
- Le frontend ne fait que de l'affichage et de la collecte de données
- Les incohérences sont impossibles même si le frontend est modifié

---

## 🔧 Installation backend

### Prérequis

- **Node.js** (v18 ou supérieur)
- **PostgreSQL** (v13 ou supérieur)

### Installation des dépendances

```bash
cd server
npm install
```

Cela installe :
- Express.js et middleware
- TypeScript et ts-node
- PostgreSQL client (pg)
- JWT, bcryptjs, Zod
- Jest pour les tests

---

## 🚀 Lancement backend

### En mode développement

```bash
cd server
npm run dev
```

Le serveur backend démarre avec :
- **Hot-reload** TypeScript automatique
- **API disponible** sur http://localhost:3000/api
- **Health check** sur http://localhost:3000/api/health

### En mode production

```bash
cd server
npm run build
npm start
```

---

## ⚙️ Variables d'environnement

Créer un fichier `.env` dans le dossier `server/` :

```env
# Base de données PostgreSQL
DATABASE_URL=postgresql://postgres:password@localhost:5432/gestion_horaires
DB_HOST=localhost
DB_PORT=5432
DB_NAME=gestion_horaires
DB_USER=postgres
DB_PASSWORD=votre_mot_de_passe

# JWT Secret (générer une clé secrète forte)
JWT_SECRET=votre_clé_secrète_jwt_super_longue_et_sécurisée_au_moins_32_caractères

# Port du serveur backend
PORT=3000

# Environment
NODE_ENV=development
```

**Variables requises** :
- `DATABASE_URL` : Chaîne de connexion PostgreSQL
- `JWT_SECRET` : Clé secrète pour signer les tokens JWT (minimum 32 caractères)
- `PORT` : Port d'écoute du serveur (généralement 3000)

**Génération d'un JWT secret sécurisé** :
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## 🧪 Lancer les tests

### Tous les tests backend

```bash
cd server
npm test
```

### Tests avec couverture de code

```bash
cd server
npm run test:coverage
```

### Tests d'intégration

```bash
cd server
npm run test:integration
```

### Tests unitaires

```bash
cd server
npm run test:unit
```

**Types de tests** :
- **Unitaires** : Test des fonctions isolées (services, utilitaires)
- **Intégration** : Test des routes API avec base de données
- **Couverture** : Rapport de couverture de code HTML dans `coverage/`
