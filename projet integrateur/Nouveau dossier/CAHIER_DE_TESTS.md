# Cahier de Tests - Système de Gestion d'Horaires

**Version:** 1.0  
**Date:** Avril 2026  
**Application:** Gestion d'Horaires - Plateforme de planification académique

---

## Table des matières

1. [Introduction](#1-introduction)
2. [Environnement de test](#2-environnement-de-test)
3. [Tests d'authentification](#3-tests-dauthentification)
4. [Tests de gestion des utilisateurs](#4-tests-de-gestion-des-utilisateurs)
5. [Tests de gestion des cours](#5-tests-de-gestion-des-cours)
6. [Tests de gestion des salles](#6-tests-de-gestion-des-salles)
7. [Tests de gestion des professeurs](#7-tests-de-gestion-des-professeurs)
8. [Tests de planification](#8-tests-de-planification)
9. [Tests d'affectation des professeurs](#9-tests-daffectation-des-professeurs)
10. [Tests du calendrier](#10-tests-du-calendrier)
11. [Tests des outils de planification](#11-tests-des-outils-de-planification)
12. [Tests de contrôle d'accès (RBAC)](#12-tests-de-contrôle-daccès-rbac)
13. [Tests de détection de conflits](#13-tests-de-détection-de-conflits)
14. [Tests de performance](#14-tests-de-performance)
15. [Matrice de traçabilité](#15-matrice-de-traçabilité)

---

## 1. Introduction

### 1.1 Objectif
Ce cahier de tests définit l'ensemble des scénarios de test pour valider le bon fonctionnement du système de gestion d'horaires académiques.

### 1.2 Portée
Les tests couvrent :
- L'authentification et l'autorisation
- La gestion des entités (utilisateurs, cours, salles, professeurs)
- La planification et l'affectation des cours
- La détection de conflits
- L'interface utilisateur et l'expérience utilisateur

### 1.3 Rôles utilisateurs
- **Admin** : Accès complet à toutes les fonctionnalités
- **RA (Responsable Académique)** : Accès à la planification et consultation

---

## 2. Environnement de test

### 2.1 Configuration requise
- **Frontend:** React (port 3000)
- **Backend:** Node.js/Express (port 3001)
- **Base de données:** PostgreSQL
- **Navigateurs:** Chrome, Firefox, Edge (dernières versions)

### 2.2 Données de test
- Utilisateur Admin : `admin@test.com` / mot de passe défini
- Utilisateur RA : `ra@test.com` / mot de passe défini
- Jeu de données : 10+ cours, 5+ salles, 8+ professeurs

### 2.3 Critères de succès
- ✅ **Réussi** : Comportement conforme aux attentes
- ⚠️ **Avertissement** : Fonctionne avec anomalies mineures
- ❌ **Échec** : Ne fonctionne pas ou erreur critique

---

## 3. Tests d'authentification

### TC-AUTH-001 : Connexion avec identifiants valides
**Priorité:** Critique  
**Prérequis:** Utilisateur existant dans la base de données

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/login` | Page de connexion affichée |
| 2 | Saisir email valide | Champ accepte l'entrée |
| 3 | Saisir mot de passe valide | Champ masque le mot de passe |
| 4 | Cliquer sur "Se connecter" | Redirection vers `/dashboard` |
| 5 | Vérifier la session | Token JWT stocké, utilisateur authentifié |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-AUTH-002 : Connexion avec identifiants invalides
**Priorité:** Critique

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/login` | Page de connexion affichée |
| 2 | Saisir email incorrect | Champ accepte l'entrée |
| 3 | Saisir mot de passe | Champ masque le mot de passe |
| 4 | Cliquer sur "Se connecter" | Message d'erreur "Identifiants invalides" |
| 5 | Vérifier l'état | Reste sur la page de connexion |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-AUTH-003 : Déconnexion
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Se connecter avec un compte valide | Dashboard affiché |
| 2 | Cliquer sur "Déconnexion" | Redirection vers `/login` |
| 3 | Tenter d'accéder à `/dashboard` | Redirection automatique vers `/login` |
| 4 | Vérifier le token | Token supprimé du localStorage |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-AUTH-004 : Protection des routes
**Priorité:** Critique

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Se déconnecter | Retour à `/login` |
| 2 | Accéder directement à `/plannings` | Redirection vers `/login` |
| 3 | Accéder directement à `/courses` | Redirection vers `/login` |
| 4 | Accéder directement à `/calendar` | Redirection vers `/login` |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-AUTH-005 : Persistance de session
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Se connecter | Dashboard affiché |
| 2 | Rafraîchir la page (F5) | Reste connecté, dashboard affiché |
| 3 | Fermer et rouvrir le navigateur | Reste connecté si token valide |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 4. Tests de gestion des utilisateurs

### TC-USER-001 : Affichage de la liste des utilisateurs (Admin)
**Priorité:** Haute  
**Rôle requis:** Admin

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Se connecter en tant qu'Admin | Dashboard affiché |
| 2 | Naviguer vers `/users` | Liste des utilisateurs affichée |
| 3 | Vérifier les colonnes | Email, Prénom, Nom, Rôle, Date de création |
| 4 | Vérifier les actions | Boutons Modifier, Archiver visibles |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-USER-002 : Accès refusé pour utilisateur RA
**Priorité:** Critique  
**Rôle requis:** RA

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Se connecter en tant que RA | Dashboard affiché |
| 2 | Tenter d'accéder à `/users` | Accès refusé ou redirection |
| 3 | Vérifier le menu | Option "Utilisateurs" non visible |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-USER-003 : Création d'un nouvel utilisateur
**Priorité:** Haute  
**Rôle requis:** Admin

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/users` | Liste des utilisateurs affichée |
| 2 | Cliquer sur "Ajouter un utilisateur" | Formulaire de création affiché |
| 3 | Remplir email, prénom, nom, rôle | Champs acceptent les données |
| 4 | Saisir un mot de passe | Champ masque le mot de passe |
| 5 | Soumettre le formulaire | Message de succès, utilisateur créé |
| 6 | Vérifier la liste | Nouvel utilisateur apparaît |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-USER-004 : Validation email unique
**Priorité:** Haute  
**Rôle requis:** Admin

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Tenter de créer un utilisateur | Formulaire affiché |
| 2 | Saisir un email déjà existant | Champ accepte l'entrée |
| 3 | Soumettre le formulaire | Message d'erreur "Email déjà utilisé" |
| 4 | Vérifier la base de données | Aucun doublon créé |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-USER-005 : Modification d'un utilisateur
**Priorité:** Moyenne  
**Rôle requis:** Admin

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/users` | Liste affichée |
| 2 | Cliquer sur "Modifier" pour un utilisateur | Formulaire pré-rempli |
| 3 | Modifier le prénom | Champ accepte la modification |
| 4 | Soumettre | Message de succès |
| 5 | Vérifier la liste | Modifications visibles |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-USER-006 : Archivage d'un utilisateur
**Priorité:** Moyenne  
**Rôle requis:** Admin

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/users` | Liste affichée |
| 2 | Cliquer sur "Archiver" | Confirmation demandée |
| 3 | Confirmer l'archivage | Utilisateur marqué comme archivé |
| 4 | Vérifier la liste | Utilisateur grisé ou masqué |
| 5 | Vérifier la base de données | `isArchived = true`, `archivedAt` renseigné |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 5. Tests de gestion des cours

### TC-COURSE-001 : Affichage de la liste des cours
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Se connecter | Dashboard affiché |
| 2 | Naviguer vers `/courses` | Liste des cours affichée |
| 3 | Vérifier les colonnes | Code, Nom, Programme, Niveau, Type de salle, Durée |
| 4 | Vérifier le tri | Possibilité de trier par colonne |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-COURSE-002 : Création d'un cours
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/courses` | Liste affichée |
| 2 | Cliquer sur "Ajouter un cours" | Formulaire affiché |
| 3 | Remplir : code, nom, programme, niveau | Champs acceptent les données |
| 4 | Sélectionner type de salle requis | Liste déroulante fonctionnelle |
| 5 | Saisir durée (en minutes) | Champ numérique accepte la valeur |
| 6 | Soumettre | Message de succès, cours créé |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-COURSE-003 : Validation code cours unique
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Tenter de créer un cours | Formulaire affiché |
| 2 | Saisir un code déjà existant | Champ accepte l'entrée |
| 3 | Soumettre | Message d'erreur "Code déjà utilisé" |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-COURSE-004 : Modification d'un cours
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/courses` | Liste affichée |
| 2 | Cliquer sur "Modifier" | Formulaire pré-rempli |
| 3 | Modifier la durée du cours | Nouvelle valeur acceptée |
| 4 | Soumettre | Message de succès |
| 5 | Vérifier | Modifications visibles |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-COURSE-005 : Archivage d'un cours
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/courses` | Liste affichée |
| 2 | Cliquer sur "Archiver" | Confirmation demandée |
| 3 | Confirmer | Cours archivé |
| 4 | Vérifier | Cours marqué comme archivé |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-COURSE-006 : Filtrage et recherche de cours
**Priorité:** Basse

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/courses` | Liste complète affichée |
| 2 | Utiliser la barre de recherche | Champ de recherche actif |
| 3 | Saisir un code de cours | Liste filtrée en temps réel |
| 4 | Effacer la recherche | Liste complète réaffichée |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 6. Tests de gestion des salles

### TC-ROOM-001 : Affichage de la liste des salles
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Naviguer vers `/rooms` | Liste des salles affichée |
| 2 | Vérifier les colonnes | Nom, Type, Capacité, Équipements |
| 3 | Vérifier les actions | Modifier, Archiver disponibles |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-ROOM-002 : Création d'une salle
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Cliquer sur "Ajouter une salle" | Formulaire affiché |
| 2 | Saisir nom de la salle | Champ accepte l'entrée |
| 3 | Sélectionner type (Classe, Labo, Amphi) | Liste déroulante fonctionnelle |
| 4 | Saisir capacité | Champ numérique accepte la valeur |
| 5 | Ajouter équipements (optionnel) | Champ texte ou tags fonctionnel |
| 6 | Soumettre | Salle créée avec succès |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-ROOM-003 : Validation nom salle unique
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Tenter de créer une salle | Formulaire affiché |
| 2 | Saisir un nom déjà existant | Champ accepte l'entrée |
| 3 | Soumettre | Message d'erreur "Nom déjà utilisé" |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-ROOM-004 : Modification d'une salle
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Cliquer sur "Modifier" | Formulaire pré-rempli |
| 2 | Modifier la capacité | Nouvelle valeur acceptée |
| 3 | Soumettre | Modifications enregistrées |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-ROOM-005 : Archivage d'une salle
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Cliquer sur "Archiver" | Confirmation demandée |
| 2 | Confirmer | Salle archivée |
| 3 | Vérifier | Salle marquée comme archivée |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 7. Tests de gestion des professeurs

### TC-PROF-001 : Affichage de la liste des professeurs
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Naviguer vers `/professors` | Liste affichée |
| 2 | Vérifier les colonnes | Prénom, Nom, Email, Spécialité |
| 3 | Vérifier les disponibilités | Affichage des créneaux horaires |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PROF-002 : Création d'un professeur
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Cliquer sur "Ajouter un professeur" | Formulaire affiché |
| 2 | Saisir prénom, nom, email | Champs acceptent les données |
| 3 | Sélectionner spécialité | Liste déroulante fonctionnelle |
| 4 | Ajouter disponibilités | Interface de sélection de créneaux |
| 5 | Soumettre | Professeur créé |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PROF-003 : Validation email professeur unique
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Tenter de créer un professeur | Formulaire affiché |
| 2 | Saisir un email déjà existant | Champ accepte l'entrée |
| 3 | Soumettre | Message d'erreur "Email déjà utilisé" |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PROF-004 : Gestion des disponibilités
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Modifier un professeur | Formulaire affiché |
| 2 | Ajouter une disponibilité (Lundi 9h-12h) | Créneau ajouté |
| 3 | Ajouter une autre disponibilité (Mercredi 14h-17h) | Créneau ajouté |
| 4 | Supprimer une disponibilité | Créneau retiré |
| 5 | Soumettre | Disponibilités enregistrées |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PROF-005 : Validation spécialité obligatoire
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Créer un professeur | Formulaire affiché |
| 2 | Remplir tous les champs sauf spécialité | Données acceptées |
| 3 | Soumettre | Message d'erreur "Spécialité requise" |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PROF-006 : Archivage d'un professeur
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Cliquer sur "Archiver" | Confirmation demandée |
| 2 | Confirmer | Professeur archivé |
| 3 | Vérifier | Professeur marqué comme archivé |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 8. Tests de planification

### TC-PLAN-001 : Affichage de la liste des planifications
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Naviguer vers `/plannings` | Liste affichée |
| 2 | Vérifier les colonnes | Cours, Salle, Date, Heure début, Heure fin, Statut |
| 3 | Vérifier les filtres | Possibilité de filtrer par date, cours, salle |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PLAN-002 : Création d'une planification
**Priorité:** Critique

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Naviguer vers `/plannings/new` | Formulaire affiché |
| 2 | Sélectionner un cours | Liste déroulante des cours actifs |
| 3 | Sélectionner une salle | Liste filtrée par type requis |
| 4 | Sélectionner date et heure | Sélecteurs de date/heure fonctionnels |
| 5 | Vérifier durée auto-calculée | Durée basée sur le cours sélectionné |
| 6 | Soumettre | Planification créée |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PLAN-003 : Validation type de salle
**Priorité:** Critique

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Créer une planification | Formulaire affiché |
| 2 | Sélectionner un cours nécessitant un "Laboratoire" | Cours sélectionné |
| 3 | Vérifier la liste des salles | Seuls les laboratoires sont proposés |
| 4 | Tenter de sélectionner une "Classe" | Option non disponible ou erreur |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PLAN-004 : Modification d'une planification
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/plannings` | Liste affichée |
| 2 | Cliquer sur "Modifier" | Formulaire pré-rempli |
| 3 | Modifier la salle | Nouvelle salle sélectionnée |
| 4 | Soumettre | Modifications enregistrées |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PLAN-005 : Annulation d'une planification
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/plannings` | Liste affichée |
| 2 | Cliquer sur "Annuler" pour une planification | Confirmation demandée |
| 3 | Confirmer | Statut changé à "cancelled" |
| 4 | Vérifier | Planification marquée comme annulée |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PLAN-006 : Suppression d'une planification
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Sélectionner une planification | Planification sélectionnée |
| 2 | Cliquer sur "Supprimer" | Confirmation demandée |
| 3 | Confirmer | Planification supprimée |
| 4 | Vérifier la liste | Planification n'apparaît plus |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-PLAN-007 : Filtrage des planifications par date
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/plannings` | Liste complète affichée |
| 2 | Sélectionner une date de début | Filtre appliqué |
| 3 | Sélectionner une date de fin | Filtre appliqué |
| 4 | Vérifier la liste | Seules les planifications dans la plage affichées |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 9. Tests d'affectation des professeurs

### TC-ASSIGN-001 : Affectation manuelle d'un professeur
**Priorité:** Critique

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à une planification sans professeur | Planification affichée |
| 2 | Cliquer sur "Affecter un professeur" | Liste des professeurs disponibles |
| 3 | Sélectionner un professeur | Professeur sélectionné |
| 4 | Confirmer | Affectation créée |
| 5 | Vérifier | Professeur associé à la planification |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-ASSIGN-002 : Validation disponibilité professeur
**Priorité:** Critique

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Créer une planification (Lundi 9h-12h) | Planification créée |
| 2 | Tenter d'affecter un professeur non disponible le lundi | Liste filtrée |
| 3 | Vérifier | Professeur non disponible n'apparaît pas ou est grisé |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-ASSIGN-003 : Validation spécialité professeur
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Créer une planification pour un cours de "Mathématiques" | Planification créée |
| 2 | Afficher la liste des professeurs disponibles | Liste filtrée |
| 3 | Vérifier | Seuls les professeurs avec spécialité compatible affichés |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-ASSIGN-004 : Détection de conflit d'affectation
**Priorité:** Critique

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Affecter un professeur à une planification (Lundi 9h-12h) | Affectation créée |
| 2 | Créer une autre planification (Lundi 10h-13h) | Planification créée |
| 3 | Tenter d'affecter le même professeur | Avertissement de conflit |
| 4 | Vérifier | Affectation refusée ou avertissement affiché |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-ASSIGN-005 : Modification d'une affectation
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à une planification avec professeur | Planification affichée |
| 2 | Cliquer sur "Modifier l'affectation" | Liste des professeurs disponibles |
| 3 | Sélectionner un autre professeur | Nouveau professeur sélectionné |
| 4 | Confirmer | Affectation mise à jour |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-ASSIGN-006 : Suppression d'une affectation
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à une planification avec professeur | Planification affichée |
| 2 | Cliquer sur "Retirer le professeur" | Confirmation demandée |
| 3 | Confirmer | Affectation supprimée |
| 4 | Vérifier | Planification sans professeur |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 10. Tests du calendrier

### TC-CAL-001 : Affichage du calendrier
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Naviguer vers `/calendar` | Calendrier affiché |
| 2 | Vérifier la vue par défaut | Vue semaine ou mois affichée |
| 3 | Vérifier les événements | Planifications affichées comme événements |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CAL-002 : Navigation dans le calendrier
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Afficher le calendrier | Vue actuelle affichée |
| 2 | Cliquer sur "Suivant" | Semaine/mois suivant affiché |
| 3 | Cliquer sur "Précédent" | Semaine/mois précédent affiché |
| 4 | Cliquer sur "Aujourd'hui" | Retour à la date actuelle |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CAL-003 : Changement de vue
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Afficher le calendrier | Vue par défaut affichée |
| 2 | Sélectionner "Vue mois" | Calendrier mensuel affiché |
| 3 | Sélectionner "Vue semaine" | Calendrier hebdomadaire affiché |
| 4 | Sélectionner "Vue jour" | Calendrier journalier affiché |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CAL-004 : Filtrage par salle
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Afficher le calendrier | Tous les événements affichés |
| 2 | Sélectionner une salle dans le filtre | Liste déroulante fonctionnelle |
| 3 | Appliquer le filtre | Seuls les événements de cette salle affichés |
| 4 | Retirer le filtre | Tous les événements réaffichés |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CAL-005 : Filtrage par professeur
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Afficher le calendrier | Tous les événements affichés |
| 2 | Sélectionner un professeur dans le filtre | Liste déroulante fonctionnelle |
| 3 | Appliquer le filtre | Seuls les cours de ce professeur affichés |
| 4 | Retirer le filtre | Tous les événements réaffichés |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CAL-006 : Filtrage par programme
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Afficher le calendrier | Tous les événements affichés |
| 2 | Sélectionner un programme | Liste déroulante fonctionnelle |
| 3 | Appliquer le filtre | Seuls les cours de ce programme affichés |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CAL-007 : Détails d'un événement
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Afficher le calendrier | Événements affichés |
| 2 | Cliquer sur un événement | Modal ou popup avec détails |
| 3 | Vérifier les informations | Cours, salle, professeur, horaires affichés |
| 4 | Fermer le modal | Retour au calendrier |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CAL-008 : Codes couleur par statut
**Priorité:** Basse

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Afficher le calendrier | Événements affichés |
| 2 | Vérifier les événements "planned" | Couleur verte ou bleue |
| 3 | Vérifier les événements "cancelled" | Couleur rouge ou grisée |
| 4 | Vérifier les événements "needs_correction" | Couleur orange ou jaune |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 11. Tests des outils de planification

### TC-TOOLS-001 : Accès aux outils de planification
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Naviguer vers `/planning-tools` | Page des outils affichée |
| 2 | Vérifier les sections | Outils disponibles listés |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-TOOLS-002 : Détection automatique de conflits
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder aux outils de planification | Page affichée |
| 2 | Cliquer sur "Détecter les conflits" | Analyse lancée |
| 3 | Attendre le résultat | Liste des conflits affichée |
| 4 | Vérifier les types de conflits | Salles, professeurs, horaires |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-TOOLS-003 : Suggestion d'affectation automatique
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Créer des planifications sans professeur | Planifications créées |
| 2 | Accéder aux outils | Page affichée |
| 3 | Cliquer sur "Suggérer des affectations" | Algorithme exécuté |
| 4 | Vérifier les suggestions | Liste de professeurs compatibles |
| 5 | Appliquer une suggestion | Affectation créée |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-TOOLS-004 : Rapport d'utilisation des salles
**Priorité:** Basse

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder aux outils | Page affichée |
| 2 | Sélectionner "Rapport d'utilisation" | Interface affichée |
| 3 | Choisir une période | Sélecteur de dates fonctionnel |
| 4 | Générer le rapport | Statistiques affichées |
| 5 | Vérifier les données | Taux d'occupation par salle |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-TOOLS-005 : Export des planifications
**Priorité:** Basse

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder aux outils | Page affichée |
| 2 | Cliquer sur "Exporter" | Options d'export affichées |
| 3 | Sélectionner format (CSV, PDF, iCal) | Format sélectionné |
| 4 | Télécharger | Fichier téléchargé |
| 5 | Vérifier le contenu | Données correctes dans le fichier |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 12. Tests de contrôle d'accès (RBAC)

### TC-RBAC-001 : Accès Admin complet
**Priorité:** Critique  
**Rôle:** Admin

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Se connecter en tant qu'Admin | Dashboard affiché |
| 2 | Accéder à `/users` | Accès autorisé |
| 3 | Accéder à `/courses` | Accès autorisé |
| 4 | Accéder à `/rooms` | Accès autorisé |
| 5 | Accéder à `/professors` | Accès autorisé |
| 6 | Accéder à `/plannings` | Accès autorisé |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-RBAC-002 : Restrictions utilisateur RA
**Priorité:** Critique  
**Rôle:** RA

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Se connecter en tant que RA | Dashboard affiché |
| 2 | Tenter d'accéder à `/users` | Accès refusé (403 ou redirection) |
| 3 | Accéder à `/courses` | Accès autorisé (lecture seule ou complète selon config) |
| 4 | Accéder à `/plannings` | Accès autorisé |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-RBAC-003 : Protection des endpoints API
**Priorité:** Critique

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Se déconnecter | Session terminée |
| 2 | Envoyer une requête GET à `/api/users` sans token | Erreur 401 Unauthorized |
| 3 | Envoyer une requête POST à `/api/courses` sans token | Erreur 401 Unauthorized |
| 4 | Envoyer une requête avec token invalide | Erreur 401 Unauthorized |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-RBAC-004 : Validation du rôle pour actions sensibles
**Priorité:** Critique  
**Rôle:** RA

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Se connecter en tant que RA | Dashboard affiché |
| 2 | Envoyer une requête POST à `/api/users` | Erreur 403 Forbidden |
| 3 | Envoyer une requête DELETE à `/api/users/:id` | Erreur 403 Forbidden |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 13. Tests de détection de conflits

### TC-CONFLICT-001 : Conflit de salle
**Priorité:** Critique

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Créer une planification (Salle A, Lundi 9h-12h) | Planification créée |
| 2 | Créer une autre planification (Salle A, Lundi 10h-13h) | Avertissement de conflit |
| 3 | Vérifier le message | "Salle déjà occupée pendant cette période" |
| 4 | Tenter de confirmer | Création bloquée ou statut "needs_correction" |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CONFLICT-002 : Conflit de professeur
**Priorité:** Critique

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Affecter Prof. Dupont (Lundi 9h-12h) | Affectation créée |
| 2 | Créer une planification (Lundi 10h-13h) | Planification créée |
| 3 | Tenter d'affecter Prof. Dupont | Avertissement de conflit |
| 4 | Vérifier le message | "Professeur déjà affecté pendant cette période" |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CONFLICT-003 : Conflit de disponibilité professeur
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Créer une planification (Mardi 14h-17h) | Planification créée |
| 2 | Tenter d'affecter un professeur non disponible le mardi | Liste filtrée |
| 3 | Vérifier | Professeur non disponible n'apparaît pas |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CONFLICT-004 : Détection de chevauchement partiel
**Priorité:** Haute

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Créer une planification (9h-11h) | Planification créée |
| 2 | Créer une planification (10h30-12h30) même salle | Conflit détecté |
| 3 | Vérifier | Chevauchement de 30 minutes identifié |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

### TC-CONFLICT-005 : Résolution de conflit
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Identifier une planification en conflit | Statut "needs_correction" |
| 2 | Modifier l'horaire ou la salle | Formulaire de modification |
| 3 | Soumettre la correction | Conflit résolu |
| 4 | Vérifier le statut | Changé à "planned" |

**Résultat:** ☐ Réussi ☐ Échec  
**Commentaires:** _______________

---

## 14. Tests de performance

### TC-PERF-001 : Temps de chargement de la liste des planifications
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Accéder à `/plannings` avec 100+ planifications | Liste affichée |
| 2 | Mesurer le temps de chargement | < 2 secondes |
| 3 | Vérifier la pagination | Pagination fonctionnelle |

**Résultat:** ☐ Réussi ☐ Échec  
**Temps mesuré:** _______________

---

### TC-PERF-002 : Temps de réponse API
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Envoyer une requête GET `/api/plannings` | Réponse reçue |
| 2 | Mesurer le temps de réponse | < 500ms |
| 3 | Vérifier la charge serveur | CPU < 80% |

**Résultat:** ☐ Réussi ☐ Échec  
**Temps mesuré:** _______________

---

### TC-PERF-003 : Affichage du calendrier avec nombreux événements
**Priorité:** Moyenne

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Afficher le calendrier avec 200+ événements | Calendrier affiché |
| 2 | Mesurer le temps de rendu | < 3 secondes |
| 3 | Tester la fluidité de navigation | Pas de lag perceptible |

**Résultat:** ☐ Réussi ☐ Échec  
**Temps mesuré:** _______________

---

### TC-PERF-004 : Recherche et filtrage
**Priorité:** Basse

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1 | Utiliser la recherche sur 500+ cours | Résultats affichés |
| 2 | Mesurer le temps de filtrage | < 1 seconde |
| 3 | Vérifier la réactivité | Filtrage en temps réel |

**Résultat:** ☐ Réussi ☐ Échec  
**Temps mesuré:** _______________

---

## 15. Matrice de traçabilité

### Couverture fonctionnelle

| Fonctionnalité | Tests associés | Priorité | Statut |
|----------------|----------------|----------|--------|
| Authentification | TC-AUTH-001 à TC-AUTH-005 | Critique | ☐ |
| Gestion utilisateurs | TC-USER-001 à TC-USER-006 | Haute | ☐ |
| Gestion cours | TC-COURSE-001 à TC-COURSE-006 | Haute | ☐ |
| Gestion salles | TC-ROOM-001 à TC-ROOM-005 | Haute | ☐ |
| Gestion professeurs | TC-PROF-001 à TC-PROF-006 | Haute | ☐ |
| Planification | TC-PLAN-001 à TC-PLAN-007 | Critique | ☐ |
| Affectation professeurs | TC-ASSIGN-001 à TC-ASSIGN-006 | Critique | ☐ |
| Calendrier | TC-CAL-001 à TC-CAL-008 | Haute | ☐ |
| Outils planification | TC-TOOLS-001 à TC-TOOLS-005 | Moyenne | ☐ |
| Contrôle d'accès | TC-RBAC-001 à TC-RBAC-004 | Critique | ☐ |
| Détection conflits | TC-CONFLICT-001 à TC-CONFLICT-005 | Critique | ☐ |
| Performance | TC-PERF-001 à TC-PERF-004 | Moyenne | ☐ |

---

## Annexes

### A. Glossaire

- **Planning** : Planification d'un cours à une date et heure précises dans une salle
- **Affectation** : Association d'un professeur à une planification
- **Conflit** : Chevauchement de ressources (salle ou professeur) sur une même période
- **Archivage** : Désactivation logique d'une entité sans suppression physique
- **RBAC** : Role-Based Access Control (contrôle d'accès basé sur les rôles)

### B. Conventions de nommage des tests

- **TC** : Test Case
- **AUTH** : Authentification
- **USER** : Utilisateurs
- **COURSE** : Cours
- **ROOM** : Salles
- **PROF** : Professeurs
- **PLAN** : Planifications
- **ASSIGN** : Affectations
- **CAL** : Calendrier
- **TOOLS** : Outils
- **RBAC** : Contrôle d'accès
- **CONFLICT** : Conflits
- **PERF** : Performance

### C. Niveaux de priorité

- **Critique** : Fonctionnalité essentielle, blocage si échec
- **Haute** : Fonctionnalité importante, impact significatif
- **Moyenne** : Fonctionnalité utile, impact modéré
- **Basse** : Fonctionnalité secondaire, impact faible

### D. Rapport de test

**Date d'exécution:** _______________  
**Testeur:** _______________  
**Version testée:** _______________  
**Environnement:** ☐ Développement ☐ Staging ☐ Production

**Résumé:**
- Tests réussis: ___ / ___
- Tests échoués: ___ / ___
- Taux de réussite: ____%

**Anomalies critiques:** _______________  
**Recommandations:** _______________

---

**Fin du cahier de tests**
