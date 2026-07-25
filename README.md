# ⏱️ Chronos

**Gestion des horaires pour le Collège La Cité** — planification de cours, détection automatique des conflits de salles/professeurs, et contrôle d'accès par rôle.

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/license-Unlicensed-lightgrey)](#)

---

## ✨ Ce que fait Chronos

- 📅 **Planification de cours** pilotée par calendrier, reflet direct de l'état côté serveur (aucune logique de filtrage côté client).
- 🚫 **Zéro conflit** — détection automatique des chevauchements de salles et d'affectations de professeurs sur les créneaux horaires.
- 🧑‍🏫 **Disponibilité des professeurs** validée avant toute affectation.
- 🔐 **RBAC strict** côté serveur — deux rôles (`admin`, `ra`) avec des permissions distinctes sur la gestion des utilisateurs, cours, salles et plannings.
- 🗃️ **Suppression douce (soft delete)** partout — aucune donnée n'est jamais perdue, tout est archivable et traçable.

## 🧱 Stack technique

| | |
|---|---|
| **Frontend** | React 18 + TypeScript (CRA), React Router, FullCalendar, Axios |
| **Backend** | Node.js + Express + TypeScript (ESM), PostgreSQL (`pg`), JWT, Zod |
| **Tests** | Jest + Supertest (backend, intégration HTTP réelle), React Testing Library (frontend) |
| **CI** | GitHub Actions — lint → tests backend (Postgres réel) → tests frontend → build |

## 📂 Structure du monorepo

```
gestion-horaires/
├── src/            # Frontend React (pages, composants, services API, contexts)
├── server/          # Backend Express (routes, services, middlewares, migrations)
├── docs/            # Documentation générée (Doxygen)
└── install.{sh,ps1,bat}  # Setup automatisé (DB + .env + npm install + migrations + seed)
```

Le frontend (`:3000`) et le backend (`:4000`) tournent comme deux processus séparés et communiquent via `REACT_APP_API_URL`.

## 🚀 Démarrage rapide

### Option 1 — script d'installation automatisé

```bash
# Windows
install.bat        # ou install.ps1

# macOS/Linux
./install.sh
```

Ce script crée la base `gestion_horaires`, génère les fichiers `.env` (avec un `JWT_SECRET` unique), installe les dépendances des deux apps, applique les migrations et seed des comptes de démo.

### Option 2 — manuel

```bash
# Backend
cd server
npm install
npm run migrate      # applique les migrations SQL sur DATABASE_URL
npm run dev           # http://localhost:4000

# Frontend (autre terminal, à la racine)
npm install
npm start              # http://localhost:3000
```

### Comptes de démo (seed)

| Rôle | Email | Mot de passe |
|---|---|---|
| Admin | `admin@collegecite.ca` | `password` |
| RA (Responsable Administratif) | `prof@collegecite.ca` | `password` |

## 🧪 Tests

```bash
# Backend — build puis jest --runInBand
cd server && npm test

# Backend — uniquement la suite "simplified" (ce que la CI exécute)
npm test -- simplified

# Frontend — run unique (non-watch)
npm test -- --watchAll=false
```

## 🔑 Règles métier importantes

- **Aucune double réservation** de salle ni double affectation de professeur sur des créneaux qui se chevauchent.
- **Pas de suppression physique** — toutes les entités (cours, salles, professeurs, utilisateurs) sont archivées, jamais supprimées ; un archivage est refusé si l'entité est encore référencée par un planning/affectation actif.
- **Le calendrier est 100% serveur** — chaque mutation déclenche un refetch complet plutôt qu'un patch d'état local, pour garantir la cohérence.

## 📖 Documentation

La documentation technique détaillée (architecture, règles de validation, workflow Git, etc.) vit dans `docs/` et dans les fichiers `*.md` à la racine et dans `server/`.

---

<sub>Projet développé dans le cadre du programme au Collège La Cité.</sub>
