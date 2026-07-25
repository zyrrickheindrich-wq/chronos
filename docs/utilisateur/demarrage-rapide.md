# Guide de démarrage rapide

## 📋 Présentation

L'application **Gestion des Horaires** permet de gérer les horaires académiques d'un établissement d'enseignement.

**Fonctionnalités principales** :
- ✅ Gestion des cours, salles et professeurs
- ✅ Création de planifications
- ✅ Affectation de professeurs
- ✅ Calendrier interactif
- ✅ Détection automatique des conflits

---

## 🚀 Lancer l'application

### Prérequis

- **Node.js** version 18 ou supérieure
- **PostgreSQL** version 13 ou supérieure
- **npm** ou **yarn**

### Installation

#### 1. Cloner le projet

```bash
git clone <url-du-repo>
cd gestion-horaires
```

#### 2. Installer les dépendances

**Backend** :
```bash
cd server
npm install
```

**Frontend** :
```bash
cd ../
npm install
```

#### 3. Configurer la base de données

```bash
# Créer la base de données PostgreSQL
createdb gestion_horaires

# Configurer les variables d'environnement
cd server
cp .env.example .env
# Éditer .env avec vos informations de connexion PostgreSQL
```

#### 4. Lancer les migrations

```bash
cd server
npm run migrate
```

### Démarrage

**Mode développement** :

```bash
# Terminal 1 - Backend
cd server
npm run dev
# Backend démarre sur http://localhost:3000

# Terminal 2 - Frontend
cd ../
npm run dev
# Frontend démarre sur http://localhost:5173
```

**Accéder à l'application** :
- Ouvrir le navigateur
- Aller sur http://localhost:5173

---

## 🔐 Connexion

### Première connexion

1. **Ouvrir l'application** dans le navigateur
2. **Saisir l'adresse courriel** : `admin@test.com`
3. **Saisir le mot de passe** : `password123`
4. **Cliquer sur "Se connecter"**

### Comptes de démonstration

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| **Admin** | admin@test.com | password123 |
| **RA** (Responsable Administratif) | ra@test.com | password123 |

⚠️ **Important** : Changez votre mot de passe lors de la première connexion.

---

## 🎯 Fonctionnalités principales

### Pour les Administrateurs

**Gestion des utilisateurs** :
1. Accéder à "Gestion des utilisateurs"
2. Créer, modifier ou archiver des utilisateurs
3. Attribuer les rôles (Admin ou RA)

### Pour les Responsables Administratifs (RA)

#### 1. Gérer les cours

**Créer un cours** :
1. Aller dans le menu **Cours**
2. Cliquer sur **"Créer un cours"**
3. Remplir le formulaire :
   - Nom : Ex. "Programmation Web"
   - Code : Ex. "INFO101"
   - Durée : 120 minutes
   - Programme : "Informatique"
   - Niveau : "Niveau 1"
   - Type de salle requis : Classe ou Labo
4. Cliquer sur **"Créer"**

#### 2. Gérer les salles

**Créer une salle** :
1. Aller dans le menu **Salles**
2. Cliquer sur **"Créer une salle"**
3. Remplir :
   - Nom : Ex. "Salle A101"
   - Type : Classe ou Labo
   - Capacité : 30 étudiants
4. Cliquer sur **"Créer"**

#### 3. Gérer les professeurs

**Créer un professeur** :
1. Aller dans le menu **Professeurs**
2. Cliquer sur **"Créer un professeur"**
3. Remplir :
   - Prénom : "Jean"
   - Nom : "Dupont"
   - Email : "jean.dupont@college.ca"
   - Spécialité : "Informatique"
4. Cliquer sur **"Créer"**

**Définir les disponibilités** :
1. Cliquer sur l'icône 📅 à côté du professeur
2. Ajouter des créneaux de disponibilité
3. Saisir date, heure début, heure fin
4. Cliquer sur **"Ajouter"**

#### 4. Créer une planification

**Étapes** :
1. Cliquer sur **"Créer une séance"** depuis le dashboard
2. Sélectionner un **cours**
3. Sélectionner une **salle** (filtrée selon le type requis)
4. Choisir une **date**
5. Saisir **heure de début** (ex: 09:00)
6. Saisir **heure de fin** (ex: 11:00)
7. Cliquer sur **"Créer la planification"**

**Validations automatiques** :
- ✅ Compatibilité salle/cours
- ✅ Pas de conflit de salle
- ✅ Horaires valides

#### 5. Affecter un professeur

**Étapes** :
1. Cliquer sur une planification dans le **calendrier**
2. Cliquer sur **"Affecter un professeur"**
3. Sélectionner un professeur dans la liste
4. Cliquer sur **"Affecter"**

**Validations automatiques** :
- ✅ Spécialité compatible avec le cours
- ✅ Pas de conflit d'horaire
- ✅ Professeur disponible sur le créneau

#### 6. Consulter le calendrier

**Accès** : Menu → Calendrier

**Vues disponibles** :
- **Jour** : Détail d'une journée
- **Semaine** : Vue sur 7 jours
- **Mois** : Vue globale

**Filtres** :
- Par salle
- Par professeur
- Par programme

**Codes couleur** :
- 🟢 Vert : Planifié
- 🔴 Rouge : Annulé
- 🟠 Orange : À corriger

---

## ✅ Checklist de démarrage

- [ ] Node.js et PostgreSQL installés
- [ ] Base de données créée et configurée
- [ ] Variables d'environnement configurées (.env)
- [ ] Migrations lancées avec succès
- [ ] Backend démarré (port 3000)
- [ ] Frontend démarré (port 5173)
- [ ] Connexion réussie avec un compte de test
- [ ] Au moins un cours créé
- [ ] Au moins une salle créée
- [ ] Au moins un professeur créé
- [ ] Une planification créée
- [ ] Un professeur affecté

---

## 🐛 Dépannage courant

### Problème : Connexion à la base de données échoue

**Solution** :
```bash
# Vérifier que PostgreSQL est en cours d'exécution
pg_ctl status

# Vérifier les variables d'environnement
cat server/.env
```

### Problème : Port déjà utilisé

**Solution** :
```bash
# Tuer les processus sur les ports 3000 et 5173
npx kill-port 3000 5173
```

### Problème : "Identifiants invalides"

**Solutions** :
- Vérifier l'email (pas d'espace)
- Vérifier le mot de passe (sensible à la casse)
- Vérifier que le compte n'est pas archivé

### Problème : "Conflit de salle"

**Solutions** :
- Choisir une autre salle
- Choisir un autre horaire
- Vérifier le calendrier pour voir les planifications existantes

---

## 📚 Documentation complète

Pour plus de détails, consultez :

- **[Manuel utilisateur complet](../USER_MANUAL.md)** - Guide détaillé de toutes les fonctionnalités
- **[Guide de planification](./planification.md)** - Détails sur la création de planifications
- **[Guide du calendrier](./calendrier.md)** - Utilisation du calendrier interactif
- **[Documentation technique](../technique/architecture.md)** - Pour les développeurs

---

## 📞 Support

Pour toute question :
1. Consultez la [FAQ](../USER_MANUAL.md#faq)
2. Consultez le [guide de dépannage](../USER_MANUAL.md#dépannage)
3. Contactez l'équipe de développement

---

**Version** : 1.0  
**Dernière mise à jour** : Avril 2026  
**Auteur** : Équipe de développement
