# Tests Manuels Rapides - Démo Gestion Horaires

## 🔐 1. Tests d'Authentification

### ✅ Test 1.1: Login Admin réussi
- **URL**: http://localhost:5173/login
- **Email**: test.admin@example.com
- **Mot de passe**: test123
- **Attendu**: Redirection vers dashboard, message "Connexion réussie"

### ✅ Test 1.2: Login RA réussi  
- **URL**: http://localhost:5173/login
- **Email**: test.ra@example.com
- **Mot de passe**: test123
- **Attendu**: Redirection vers dashboard, accès aux fonctionnalités RA

### ❌ Test 1.3: Login échec (mauvais mot de passe)
- **Email**: admin@test.com
- **Mot de passe**: wrongpassword
- **Attendu**: Message "Identifiants invalides", reste sur page login

### ❌ Test 1.4: Login échec (email inexistant)
- **Email**: inexistant@test.com
- **Mot de passe**: password123
- **Attendu**: Message "Identifiants invalides"

---

## 📚 2. Tests Gestion des Cours

### ✅ Test 2.1: Créer un cours valide
- **Navigation**: Dashboard → Cours
- **Formulaire**:
  - Nom: "Mathématiques Avancées"
  - Code: "MATH201"
  - Durée: 90
  - Type salle: "Classe"
  - Programme: "Informatique"
  - Niveau: "L2"
- **Attendu**: Message "Cours créé avec succès", cours apparaît dans la liste

### ❌ Test 2.2: Créer un cours avec code dupliqué
- **Formulaire**: Même code "MATH101" qu'un cours existant
- **Attendu**: Message "Code déjà utilisé"

### ❌ Test 2.3: Créer un cours avec données invalides
- **Formulaire**: Nom vide
- **Attendu**: Message "Le nom du cours doit contenir entre 1 et 255 caractères"

### ✅ Test 2.4: Modifier un cours
- **Action**: Cliquer sur "Modifier" sur un cours existant
- **Modification**: Changer la durée de 90 à 120 minutes
- **Attendu**: Message "Cours modifié avec succès"

### ✅ Test 2.5: Archiver un cours
- **Action**: Cliquer sur "Archiver" sur un cours
- **Confirmation**: Accepter la confirmation
- **Attendu**: Message "Cours archivé avec succès", cours disparait de la liste

---

## 🏫 3. Tests Gestion des Salles

### ✅ Test 3.1: Créer une salle valide
- **Navigation**: Dashboard → Salles
- **Formulaire**:
  - Nom: "Salle C"
  - Type: "Classe"
  - Capacité: 25
- **Attendu**: Message "Salle créée avec succès"

### ❌ Test 3.2: Créer une salle avec nom dupliqué
- **Formulaire**: Même nom "Salle A" qu'une salle existante
- **Attendu**: Message "Nom déjà utilisé"

### ❌ Test 3.3: Créer une salle avec capacité invalide
- **Formulaire**: Capacité = 0 ou négative
- **Attendu**: Message "La capacité doit être supérieure à 0"

### ✅ Test 3.4: Modifier une salle
- **Action**: Cliquer sur "Modifier" sur "Salle A"
- **Modification**: Changer capacité de 30 à 35
- **Attendu**: Message "Salle modifiée avec succès"

---

## 👨‍🏫 4. Tests Gestion des Professeurs

### ✅ Test 4.1: Créer un professeur valide
- **Navigation**: Dashboard → Professeurs
- **Formulaire**:
  - Prénom: "Pierre"
  - Nom: "Durand"
  - Spécialité: "Informatique"
- **Attendu**: Message "Professeur créé avec succès"

### ✅ Test 4.2: Archiver un professeur
- **Action**: Cliquer sur "Archiver" sur un professeur
- **Attendu**: Message "Professeur archivé avec succès"

### ❌ Test 4.3: Archiver professeur avec affectations
- **Prérequis**: Professeur affecté à une séance active
- **Action**: Tenter d'archiver
- **Attendu**: Message "Impossible : professeur affecté à une séance non annulée"

---

## 📅 5. Tests Planifications

### ✅ Test 5.1: Créer une planification valide
- **Navigation**: Dashboard → Nouveau Planning
- **Formulaire**:
  - Cours: "Mathématiques" (requiert Classe)
  - Salle: "Salle A" (type Classe)
  - Date: "2024-01-15"
  - Heure début: "09:00"
  - Heure fin: "10:30"
- **Attendu**: Message "Planning créé avec succès"

### ❌ Test 5.2: Conflit de salle
- **Scénario**: Créer un planning dans "Salle A" le même jour 09:00-10:30
- **Deuxième planning**: Tenter de créer dans "Salle A" même jour 10:00-11:30
- **Attendu**: Message "Conflit de salle : la salle est déjà occupée sur cette plage horaire"

### ❌ Test 5.3: Salle incompatible
- **Cours**: "Physique" (requiert Labo)
- **Salle**: "Salle A" (type Classe)
- **Attendu**: Message "Salle incompatible avec le type de cours requis"

### ❌ Test 5.4: Plage horaire invalide
- **Heure début**: "10:30"
- **Heure fin**: "09:00"
- **Attendu**: Message "L'heure de fin doit être après l'heure de début"

---

## 👨‍🏫 6. Tests Affectations Professeurs

### ✅ Test 6.1: Affecter un professeur disponible
- **Prérequis**: Planning créé sans professeur
- **Navigation**: Calendrier → Cliquer sur la séance
- **Action**: "Affecter un professeur" → Sélectionner "Jean Dupont"
- **Attendu**: Message "Professeur affecté avec succès"

### ❌ Test 6.2: Conflit horaire professeur
- **Scénario**: Professeur déjà affecté 09:00-11:00
- **Tenter**: Affecter même professeur 10:00-12:00 même jour
- **Attendu**: Message "Conflit horaire professeur"

### ❌ Test 6.3: Professeur non disponible
- **Scénario**: Professeur sans disponibilité enregistrée pour la plage
- **Attendu**: Message "Professeur non disponible sur cette plage horaire"

---

## 📅 7. Tests Calendrier

### ✅ Test 7.1: Affichage calendrier
- **Navigation**: Dashboard → Calendrier
- **Attendu**: Vue semaine avec les séances créées

### ✅ Test 7.2: Filtrer par salle
- **Action**: Sélectionner "Salle A" dans les filtres
- **Attendu**: Uniquement les séances en Salle A s'affichent

### ✅ Test 7.3: Afficher les séances annulées
- **Action**: Cocher "Afficher les annulées"
- **Attendu**: Les séances annulées apparaissent en grisé

### ✅ Test 7.4: Annuler une séance
- **Action**: Cliquer sur une séance → "Annuler la séance"
- **Confirmation**: Accepter
- **Attendu**: Message "Séance annulée avec succès", séance marquée comme annulée

---

## 🔐 8. Tests RBAC (Contrôle d'Accès)

### ❌ Test 8.1: RA tente d'accéder aux fonctionnalités Admin
- **Utilisateur**: ra@test.com
- **Tenter**: Accéder à la gestion des utilisateurs
- **Attendu**: Message "Droits insuffisants" ou page 403

### ✅ Test 8.2: RA accès aux fonctionnalités autorisées
- **Utilisateur**: ra@test.com
- **Actions**: Créer cours, salles, professeurs, planifications
- **Attendu**: Toutes les fonctionnalités accessibles

### ❌ Test 8.3: Non authentifié
- **Action**: Accéder directement à http://localhost:5173/courses sans être connecté
- **Attendu**: Redirection vers page login

---

## 📊 9. Tests Messages d'Erreur

### ✅ Test 9.1: Validation formulaire
- **Action**: Soumettre formulaire vide
- **Attendu**: Messages d'erreur pour chaque champ requis

### ✅ Test 9.2: Erreur réseau
- **Action**: Déconnecter le backend puis tenter une action
- **Attendu**: Message "Erreur de connexion au serveur"

### ✅ Test 9.3: Ressource introuvable
- **Action**: Tenter de modifier un cours qui n'existe pas
- **Attendu**: Message "Cours introuvable"

---

## 🎯 10. Scénarios Complets pour Démo

### 🎬 Scénario 1: Workflow complet de planification
1. **Login** en tant que RA
2. **Créer** un nouveau cours "Algorithmique" (ALGO101, 120min, Labo)
3. **Créer** une nouvelle salle "Labo C" (Labo, 20 places)
4. **Créer** un professeur "Marie Curie" (spécialité: Physique)
5. **Créer** une planification avec le nouveau cours dans la nouvelle salle
6. **Affecter** le professeur à la séance
7. **Vérifier** l'affichage dans le calendrier
8. **Annuler** la séance et vérifier le changement de statut

### 🎬 Scénario 2: Gestion des conflits
1. **Créer** une planification MATH101 en Salle A 09:00-11:00
2. **Tenter** de créer PHYS101 en Salle A 10:00-12:00 → **Conflit salle**
3. **Créer** PHYS101 en Labo B 10:00-12:00 → **Succès**
4. **Affecter** Jean Dupont à MATH101
5. **Tenter** d'affecter Jean Dupont à PHYS101 → **Conflit professeur**
6. **Affecter** Marie Martin à PHYS101 → **Succès**

### 🎬 Scénario 3: Tests limites
1. **Créer** un planning avec heure fin = heure début → **Erreur validation**
2. **Créer** un planning avec durée 8h+ → **Erreur validation**
3. **Tenter** d'archiver un cours utilisé → **Erreur protection**
4. **Modifier** un cours existant → **Succès avec mise à jour**

---

## 📋 Checklist de Validation Démo

- [ ] Login/Logout fonctionnel
- [ ] CRUD Cours complet avec validations
- [ ] CRUD Salles complet avec validations
- [ ] CRUD Professeurs complet
- [ ] Planifications avec détection conflits
- [ ] Affectations professeurs avec validations
- [ ] Calendrier avec filtres et affichage
- [ ] RBAC respecté (RA vs Admin)
- [ ] Messages d'erreur clairs
- [ ] Design responsive et moderne

---

## 🚀 Instructions pour la Démo

1. **Démarrer le backend**: `cd server && npm run dev`
2. **Démarrer le frontend**: `cd .. && npm run dev`
3. **Ouvrir** http://localhost:5173
4. **Utiliser** les comptes: admin@test.com / ra@test.com (password: password123)
5. **Suivre** les scénarios ci-dessus pour démontrer les fonctionnalités

---

**Temps estimé pour la démo complète**: 15-20 minutes  
**Points clés à démontrer**: Facilité d'utilisation, détection des conflits, gestion des erreurs, design moderne
