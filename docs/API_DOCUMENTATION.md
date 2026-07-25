# Documentation API - Système de Gestion d'Horaires

**Version:** 1.0  
**Base URL:** `http://localhost:3000/api`  
**Dernière mise à jour:** Avril 2026

---

## 📚 Table des matières

1. [Introduction](#introduction)
2. [Authentification](#authentification)
3. [Endpoints](#endpoints)
4. [Codes de statut](#codes-de-statut)
5. [Exemples de requêtes](#exemples-de-requêtes)
6. [Swagger UI](#swagger-ui)

---

## 🎯 Introduction

L'API REST du système de gestion d'horaires permet de :
- Gérer les utilisateurs, cours, salles et professeurs
- Créer et gérer des planifications
- Affecter des professeurs aux cours
- Détecter automatiquement les conflits horaires

### Technologies

- **Framework** : Express.js + TypeScript
- **Base de données** : PostgreSQL 14
- **Authentification** : JWT (JSON Web Tokens)
- **Validation** : Zod
- **Documentation** : Swagger/OpenAPI 3.0

---

## 🔐 Authentification

### Obtenir un token JWT

**Endpoint :** `POST /api/auth/login`

**Corps de la requête :**
```json
{
  "email": "admin@lacite.ca",
  "password": "Admin123!"
}
```

**Réponse (200 OK) :**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "admin@lacite.ca",
    "role": "ADMIN"
  }
}
```

### Utiliser le token

Incluez le token dans le header `Authorization` de toutes les requêtes protégées :

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Exemple avec curl :**
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:3000/api/users
```

**Exemple avec JavaScript (fetch) :**
```javascript
const response = await fetch('http://localhost:3000/api/users', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
```

---

## 📋 Endpoints

### Authentication

| Méthode | Endpoint | Description | Auth | Rôle |
|---------|----------|-------------|------|------|
| POST | `/api/auth/login` | Connexion utilisateur | ❌ | - |
| GET | `/api/auth/me` | Profil utilisateur | ✅ | Tous |

### Users (Admin uniquement)

| Méthode | Endpoint | Description | Auth | Rôle |
|---------|----------|-------------|------|------|
| GET | `/api/users` | Liste des utilisateurs | ✅ | ADMIN |
| POST | `/api/users` | Créer un utilisateur | ✅ | ADMIN |
| PUT | `/api/users/:id` | Modifier un utilisateur | ✅ | ADMIN |
| DELETE | `/api/users/:id` | Archiver un utilisateur | ✅ | ADMIN |

### Courses

| Méthode | Endpoint | Description | Auth | Rôle |
|---------|----------|-------------|------|------|
| GET | `/api/courses` | Liste des cours | ✅ | RA |
| GET | `/api/courses/:id` | Détails d'un cours | ✅ | RA |
| POST | `/api/courses` | Créer un cours | ✅ | RA |
| PUT | `/api/courses/:id` | Modifier un cours | ✅ | RA |
| DELETE | `/api/courses/:id` | Archiver un cours | ✅ | RA |

### Rooms

| Méthode | Endpoint | Description | Auth | Rôle |
|---------|----------|-------------|------|------|
| GET | `/api/rooms` | Liste des salles | ✅ | RA |
| GET | `/api/rooms/:id` | Détails d'une salle | ✅ | RA |
| POST | `/api/rooms` | Créer une salle | ✅ | RA |
| PUT | `/api/rooms/:id` | Modifier une salle | ✅ | RA |
| DELETE | `/api/rooms/:id` | Archiver une salle | ✅ | RA |

### Professors

| Méthode | Endpoint | Description | Auth | Rôle |
|---------|----------|-------------|------|------|
| GET | `/api/professors` | Liste des professeurs | ✅ | RA |
| GET | `/api/professors/:id` | Détails d'un professeur | ✅ | RA |
| POST | `/api/professors` | Créer un professeur | ✅ | RA |
| PUT | `/api/professors/:id` | Modifier un professeur | ✅ | RA |
| DELETE | `/api/professors/:id` | Archiver un professeur | ✅ | RA |

### Plannings

| Méthode | Endpoint | Description | Auth | Rôle |
|---------|----------|-------------|------|------|
| GET | `/api/plannings` | Liste des planifications | ✅ | RA |
| GET | `/api/plannings/:id` | Détails d'une planification | ✅ | RA |
| POST | `/api/plannings` | Créer une planification | ✅ | RA |
| PUT | `/api/plannings/:id` | Modifier une planification | ✅ | RA |
| DELETE | `/api/plannings/:id` | Supprimer une planification | ✅ | RA |

### Assignments

| Méthode | Endpoint | Description | Auth | Rôle |
|---------|----------|-------------|------|------|
| GET | `/api/assignments` | Liste des affectations | ✅ | RA |
| POST | `/api/assignments` | Créer une affectation | ✅ | RA |
| PUT | `/api/assignments/:id` | Modifier une affectation | ✅ | RA |
| DELETE | `/api/assignments/:id` | Supprimer une affectation | ✅ | RA |

### Health

| Méthode | Endpoint | Description | Auth | Rôle |
|---------|----------|-------------|------|------|
| GET | `/api/health` | État du système | ❌ | - |

---

## 📊 Codes de statut

| Code | Signification | Description |
|------|---------------|-------------|
| 200 | OK | Requête réussie |
| 201 | Created | Ressource créée avec succès |
| 400 | Bad Request | Données invalides |
| 401 | Unauthorized | Token manquant ou invalide |
| 403 | Forbidden | Permissions insuffisantes |
| 404 | Not Found | Ressource non trouvée |
| 409 | Conflict | Conflit horaire détecté |
| 500 | Internal Server Error | Erreur serveur |

---

## 🔍 Exemples de requêtes

### 1. Connexion

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@lacite.ca",
    "password": "Admin123!"
  }'
```

**Réponse :**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJhZG1pbkBsYWNpdGUuY2EiLCJyb2xlIjoiQURNSU4iLCJpYXQiOjE2NDU1NjAwMDAsImV4cCI6MTY0NTY0NjQwMH0.abc123",
  "user": {
    "id": 1,
    "email": "admin@lacite.ca",
    "role": "ADMIN"
  }
}
```

### 2. Créer un cours

```bash
curl -X POST http://localhost:3000/api/courses \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Mathématiques avancées",
    "code": "MATH301",
    "duration": 3,
    "required_room_type": "CLASSE",
    "program": "Informatique"
  }'
```

**Réponse (201 Created) :**
```json
{
  "id": 1,
  "name": "Mathématiques avancées",
  "code": "MATH301",
  "duration": 3,
  "required_room_type": "CLASSE",
  "program": "Informatique",
  "is_archived": false,
  "created_at": "2026-04-17T09:00:00.000Z"
}
```

### 3. Créer une planification

```bash
curl -X POST http://localhost:3000/api/plannings \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "course_id": 1,
    "room_id": 1,
    "day_date": "2026-03-24",
    "start_time": "09:00",
    "end_time": "12:00"
  }'
```

**Réponse (201 Created) :**
```json
{
  "id": 1,
  "course_id": 1,
  "room_id": 1,
  "day_date": "2026-03-24",
  "start_time": "09:00",
  "end_time": "12:00",
  "status": "PLANNED",
  "created_by": 1,
  "created_at": "2026-04-17T09:00:00.000Z"
}
```

**Réponse en cas de conflit (409 Conflict) :**
```json
{
  "error": "Conflit horaire détecté",
  "details": "La salle A101 est déjà occupée de 09:00 à 12:00 le 2026-03-24"
}
```

### 4. Affecter un professeur

```bash
curl -X POST http://localhost:3000/api/assignments \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "planning_id": 1,
    "professor_id": 1
  }'
```

**Réponse (201 Created) :**
```json
{
  "id": 1,
  "planning_id": 1,
  "professor_id": 1,
  "created_at": "2026-04-17T09:00:00.000Z"
}
```

**Réponse en cas d'incompatibilité (400 Bad Request) :**
```json
{
  "error": "Spécialité incompatible",
  "details": "Le professeur avec spécialité 'Physique' ne peut pas enseigner un cours de 'Mathématiques'"
}
```

### 5. Lister les planifications avec filtres

```bash
# Filtrer par date
curl "http://localhost:3000/api/plannings?date=2026-03-24" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filtrer par salle
curl "http://localhost:3000/api/plannings?room_id=1" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filtrer par professeur
curl "http://localhost:3000/api/plannings?professor_id=1" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 6. Vérifier l'état du système

```bash
curl http://localhost:3000/api/health
```

**Réponse (200 OK) :**
```json
{
  "status": "healthy",
  "timestamp": "2026-04-17T09:00:00.000Z",
  "database": "connected",
  "uptime": 3600
}
```

---

## 📖 Swagger UI

### Accéder à la documentation interactive

Une fois le serveur démarré avec Swagger configuré :

**URL :** http://localhost:3000/api-docs

### Fonctionnalités Swagger UI

- ✅ **Explorer tous les endpoints** avec descriptions détaillées
- ✅ **Tester les requêtes** directement depuis l'interface
- ✅ **S'authentifier** avec un token JWT
- ✅ **Voir les schémas** de données (modèles)
- ✅ **Copier les exemples** de requêtes

### Installation de Swagger

```bash
cd server
npm install --save swagger-jsdoc swagger-ui-express
npm install --save-dev @types/swagger-jsdoc @types/swagger-ui-express
```

Voir [`server/SWAGGER_SETUP.md`](../server/SWAGGER_SETUP.md) pour les détails d'intégration.

---

## 🔒 Sécurité

### Bonnes pratiques

1. **Toujours utiliser HTTPS** en production
2. **Ne jamais exposer les tokens** dans les logs
3. **Valider toutes les entrées** côté serveur (Zod)
4. **Limiter le taux de requêtes** (rate limiting)
5. **Utiliser des secrets forts** pour JWT_SECRET

### Headers de sécurité recommandés

```javascript
app.use(helmet()); // Helmet.js pour headers de sécurité
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}));
```

---

## 📊 Limites et quotas

| Ressource | Limite |
|-----------|--------|
| Taille max requête | 10 MB |
| Timeout requête | 30 secondes |
| Taux de requêtes | 100 req/min par IP |
| Durée token JWT | 24 heures |

---

## 🐛 Gestion des erreurs

### Format standard des erreurs

```json
{
  "error": "Message d'erreur principal",
  "details": "Détails supplémentaires optionnels",
  "timestamp": "2026-04-17T09:00:00.000Z"
}
```

### Erreurs de validation (400)

```json
{
  "error": "Erreur de validation",
  "errors": [
    {
      "path": ["email"],
      "message": "Format email invalide"
    },
    {
      "path": ["password"],
      "message": "Le mot de passe est requis"
    }
  ]
}
```

---

## 📚 Ressources supplémentaires

- [Guide d'installation](../INSTALLATION.md)
- [Architecture technique](./technique/architecture.md)
- [Stratégie de tests](./tests/strategie-tests.md)
- [Décisions d'architecture](./technique/decisions-architecture.md)

---

## 🔄 Changelog API

| Version | Date | Modifications |
|---------|------|---------------|
| 1.0.0 | 2026-04-17 | Version initiale de l'API |

---

**Document maintenu par l'équipe de développement**  
**Dernière révision :** Avril 2026  
**Support :** support@lacite.ca
