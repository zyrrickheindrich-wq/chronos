# DIAGRAMME USE CASE - SYSTÈME DE GESTION HORAIRES

## 👤 Acteurs

### Admin
- Gestion des utilisateurs (CRUD)
- Accès complet à toutes les fonctionnalités

### RA (Responsable Académique)
- Gestion des cours
- Gestion des salles  
- Gestion des professeurs
- Gestion des disponibilités professeurs
- Création/modification des planifications
- Affectation des professeurs aux planifications
- Consultation du calendrier

## 📋 Use Cases principaux

### Gestion des cours
```
UC1: Créer un cours
  Acteur: RA
  Préconditions: Authentifié
  Scénario:
    1. RA accède à la page "Cours"
    2. RA remplit le formulaire (nom, code, durée, programme, niveau, type salle)
    3. RA valide et soumet
    4. Système crée le cours
  Post-conditions: Cours créé et disponible

UC2: Modifier un cours
  Acteur: RA
  Préconditions: Authentifié, cours existe
  Scénario:
    1. RA sélectionne un cours existant
    2. RA modifie les informations
    3. RA soumet les modifications
    4. Système met à jour le cours
  Post-conditions: Cours mis à jour

UC3: Archiver un cours
  Acteur: RA
  Préconditions: Authentifié, cours non utilisé dans planning actif
  Scénario:
    1. RA clique sur "Archiver" pour un cours
    2. Système vérifie que le cours n'est pas utilisé
    3. Système archive le cours (is_archived = true)
  Post-conditions: Cours archivé, plus visible dans la liste active
```

### Gestion des salles
```
UC4: Créer une salle
  Acteur: RA
  Préconditions: Authentifié
  Scénario:
    1. RA accède à la page "Salles"
    2. RA remplit le formulaire (nom, type, capacité)
    3. RA valide et soumet
    4. Système crée la salle
  Post-conditions: Salle créée et disponible

UC5: Archiver une salle
  Acteur: RA
  Préconditions: Authentifié, salle non utilisée dans planning actif
  Scénario:
    1. RA clique sur "Archiver" pour une salle
    2. Système vérifie que la salle n'est pas utilisée
    3. Système archive la salle
  Post-conditions: Salle archivée
```

### Gestion des professeurs
```
UC6: Créer un professeur
  Acteur: RA
  Préconditions: Authentifié
  Scénario:
    1. RA accède à la page "Professeurs"
    2. RA remplit le formulaire (prénom, nom, spécialité)
    3. RA valide et soumet
    4. Système crée le professeur
  Post-conditions: Professeur créé et disponible

UC7: Archiver un professeur
  Acteur: RA
  Préconditions: Authentifié, professeur sans affectation active
  Scénario:
    1. RA clique sur "Archiver" pour un professeur
    2. Système vérifie que le professeur n'a pas d'affectation active
    3. Système archive le professeur
  Post-conditions: Professeur archivé

UC8: Définir les disponibilités
  Acteur: RA
  Préconditions: Authentifié, professeur existe
  Scénario:
    1. RA accède à la page "Professeurs"
    2. RA sélectionne un professeur
    3. RA ajoute des disponibilités (date, heure début, heure fin)
    4. Système enregistre les disponibilités
  Post-conditions: Disponibilités enregistrées
```

### Gestion des planifications
```
UC9: Créer une planification (sans professeur)
  Acteur: RA
  Préconditions: Authentifié, cours et salle existent
  Scénario:
    1. RA accède à la page "Créer une planification"
    2. RA sélectionne un cours, une salle, date et heures
    3. RA valide et soumet
    4. Système vérifie la compatibilité salle/cours
    5. Système vérifie l'absence de conflit salle
    6. Système crée la planification (status = 'planned')
  Post-conditions: Planification créée, sans professeur affecté

UC10: Modifier une planification
  Acteur: RA
  Préconditions: Authentifié, planification existe
  Scénario:
    1. RA clique sur "Modifier" pour une planification
    2. RA modifie les informations dans la modale
    3. RA peut changer le professeur affecté
    4. RA soumet les modifications
    5. Système valide et met à jour la planification
    6. Système met à jour l'affectation si nécessaire
  Post-conditions: Planification mise à jour

UC11: Annuler une séance
  Acteur: RA
  Préconditions: Authentifié, planification active
  Scénario:
    1. RA clique sur "Annuler" pour une planification
    2. Système met le statut à 'cancelled'
    3. Planning reste en DB mais disparaît du calendrier
  Post-conditions: Planification annulée
```

### Affectation professeur
```
UC12: Affecter un professeur à une planification
  Acteur: RA
  Préconditions: Authentifié, planification existe, professeur existe
  Scénario:
    1. RA clique sur "Affecter" pour une planification
    2. RA sélectionne un professeur dans la modale
    3. RA soumet l'affectation
    4. Système vérifie que la planification est active
    5. Système vérifie que le professeur n'est pas archivé
    6. Système vérifie la disponibilité du professeur (date précise)
    7. Système vérifie l'absence de conflit horaire
    8. Système crée l'affectation
  Post-conditions: Professeur affecté à la planification

UC13: Modifier l'affectation professeur
  Acteur: RA
  Préconditions: Authentifié, affectation existe
  Scénario:
    1. RA clique sur "Modifier" pour une planification
    2. RA change le professeur dans la modale
    3. RA soumet les modifications
    4. Système supprime l'ancienne affectation
    5. Système crée la nouvelle affectation
  Post-conditions: Affectation mise à jour

UC14: Retirer l'affectation professeur
  Acteur: RA
  Préconditions: Authentifié, affectation existe
  Scénario:
    1. RA clique sur "Retirer" pour une planification
    2. Système supprime l'affectation
  Post-conditions: Planification sans professeur affecté
```

### Consultation
```
UC15: Consulter le calendrier
  Acteur: RA
  Préconditions: Authentifié
  Scénario:
    1. RA accède à la page "Calendrier"
    2. RA visualise les planifications avec filtres
    3. RA peut filtrer par salle, professeur, programme
    4. RA peut cliquer sur un événement pour voir les détails
  Post-conditions: Calendrier affiché avec données synchronisées

UC16: Consulter la liste des planifications
  Acteur: RA
  Préconditions: Authentifié
  Scénario:
    1. RA accède à la page "Planifications"
    2. RA visualise toutes les planifications
    3. RA peut voir les affectations professeur
    4. RA peut filtrer et rechercher
  Post-conditions: Liste de planifications affichée
```

## 🔐 Contraintes et validations

### Contraintes métier
- Une planification ne peut avoir qu'**0 ou 1** professeur affecté
- Les planifications annulées sont exclues du calendrier
- Les entités actives ne peuvent pas être archivées si utilisées
- La disponibilité professeur est par **date précise**

### Validations système
- Authentification requise pour toutes les opérations
- Vérification des permissions (admin vs RA)
- Validation des données côté backend
- Détection des conflits horaires
- Transactions atomiques pour les modifications

## 📊 Flux principaux

### Flux de création planification
```
RA → UI Création → POST /plannings → Validation → Création planning → Re-fetch calendrier
```

### Flux d'affectation professeur
```
RA → UI Affectation → POST /assignments → Validation complète → Création affectation → Re-fetch calendrier
```

### Flux d'annulation
```
RA → UI Annuler → PATCH /plannings/:id → Update status → Re-fetch calendrier
```
