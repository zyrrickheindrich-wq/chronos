# Utilisation du calendrier

## 📋 Objectif

Le calendrier permet de visualiser toutes les planifications de manière interactive et intuitive.

---

## 🎯 Accès

**Menu** → **Calendrier**

---

## 📅 Vues disponibles

### Vue Jour

**Caractéristiques** :
- Affiche tous les cours d'une journée spécifique
- Horaires de 08:00 à 20:00
- Vue détaillée avec toutes les informations

**Idéal pour** :
- Voir le détail d'une journée
- Vérifier les créneaux disponibles
- Planifier une nouvelle séance

### Vue Semaine

**Caractéristiques** :
- Affiche 7 jours consécutifs
- Vue d'ensemble de la semaine
- Colonnes par jour

**Idéal pour** :
- Planifier plusieurs jours à l'avance
- Voir les récurrences hebdomadaires
- Identifier les jours chargés

### Vue Mois

**Caractéristiques** :
- Affiche tout le mois
- Vue globale compacte
- Événements résumés

**Idéal pour** :
- Vision long terme
- Planification mensuelle
- Identifier les périodes creuses

---

## 🎨 Codes couleur

Les événements sont colorés selon leur statut :

| Couleur | Statut | Signification |
|---------|--------|---------------|
| 🟢 **Vert** | PLANNED | Planifié - Séance confirmée |
| 🔴 **Rouge** | CANCELLED | Annulé - Séance annulée |
| 🟠 **Orange** | TO_FIX / NEEDS_CORRECTION | À corriger - Nécessite révision |

---

## 🔍 Filtres

### Filtrer par salle

**Utilité** : Voir toutes les réservations d'une salle spécifique

**Étapes** :
1. Cliquer sur le filtre **"Salle"**
2. Sélectionner une ou plusieurs salles
3. Le calendrier affiche uniquement les cours dans ces salles

**Cas d'usage** :
- Vérifier la disponibilité d'une salle
- Voir l'occupation d'un laboratoire
- Planifier dans une salle spécifique

### Filtrer par professeur

**Utilité** : Voir l'emploi du temps d'un professeur

**Étapes** :
1. Cliquer sur le filtre **"Professeur"**
2. Sélectionner un professeur
3. Voir tous les cours de ce professeur

**Cas d'usage** :
- Vérifier la charge de travail d'un professeur
- Identifier les créneaux disponibles
- Éviter les conflits d'affectation

### Filtrer par programme

**Utilité** : Voir tous les cours d'un programme spécifique

**Étapes** :
1. Cliquer sur le filtre **"Programme"**
2. Sélectionner un programme (ex: "Informatique")
3. Voir tous les cours de ce programme

**Cas d'usage** :
- Vue d'ensemble d'un programme
- Planification par département
- Vérification de la répartition des cours

---

## 🖱️ Interactions

### Cliquer sur un événement

**Action** : Ouvre une fenêtre modale avec les détails complets

**Informations affichées** :
- **Cours** : Code et nom (ex: INFO101 - Programmation Web)
- **Salle** : Nom et type (ex: Labo A - Laboratoire)
- **Date** : Jour de la séance
- **Horaire** : Heure de début et fin (ex: 09:00 - 11:00)
- **Professeur** : Nom du professeur affecté (si applicable)
- **Statut** : Planifié, Annulé, À corriger

### Actions disponibles depuis la modale

| Action | Icône | Description |
|--------|-------|-------------|
| **Modifier** | ✏️ | Modifier la planification (cours, salle, horaires) |
| **Supprimer** | 🗑️ | Supprimer définitivement la planification |
| **Annuler** | ❌ | Annuler la planification (réversible) |
| **Réactiver** | ✅ | Réactiver une planification annulée |
| **Affecter professeur** | 👨‍🏫 | Affecter un professeur à la séance |
| **Retirer professeur** | ➖ | Retirer le professeur affecté |

---

## 🗓️ Navigation

### Boutons de navigation

- **◀️ Précédent** : Jour/Semaine/Mois précédent
- **Aujourd'hui** : Retour à la date actuelle
- **▶️ Suivant** : Jour/Semaine/Mois suivant

### Raccourcis clavier

| Raccourci | Action |
|-----------|--------|
| `←` | Période précédente |
| `→` | Période suivante |
| `T` | Aller à aujourd'hui |
| `Échap` | Fermer la modale |

---

## 📊 Informations affichées sur les événements

### Vue Jour et Semaine

**Format** :
```
[Heure début] Code cours
Salle
Professeur (si affecté)
```

**Exemple** :
```
09:00 INFO101
Labo A
J. Dupont
```

### Vue Mois

**Format compact** :
```
Code cours - Salle
```

**Exemple** :
```
INFO101 - Labo A
```

---

## 💡 Conseils d'utilisation

### Vérifier la disponibilité d'une salle

1. Utiliser le filtre **Salle**
2. Sélectionner la salle souhaitée
3. Passer en vue **Semaine** ou **Jour**
4. Identifier les créneaux libres (espaces blancs)

### Planifier un cours récurrent

1. Créer la première planification
2. Noter le jour et l'horaire
3. Utiliser la vue **Mois** pour visualiser
4. Créer les planifications suivantes aux mêmes horaires

### Identifier les conflits potentiels

1. Filtrer par **Professeur**
2. Vérifier qu'il n'y a pas de chevauchements
3. Si chevauchement, modifier les horaires ou choisir un autre professeur

### Gérer les annulations

1. Cliquer sur l'événement à annuler
2. Cliquer sur **❌ Annuler**
3. L'événement devient rouge
4. La salle et le professeur sont libérés
5. Possibilité de réactiver plus tard

---

## 🎯 Cas d'usage courants

### Cas 1 : Vérifier l'emploi du temps d'un professeur

**Objectif** : Voir tous les cours d'un professeur pour la semaine

**Étapes** :
1. Aller dans **Calendrier**
2. Sélectionner la vue **Semaine**
3. Appliquer le filtre **Professeur**
4. Sélectionner le professeur
5. Visualiser tous ses cours de la semaine

### Cas 2 : Trouver une salle disponible

**Objectif** : Trouver une salle libre le lundi à 14h

**Étapes** :
1. Aller dans **Calendrier**
2. Naviguer jusqu'au lundi souhaité
3. Passer en vue **Jour**
4. Regarder les créneaux de 14h
5. Tester différentes salles avec le filtre
6. Identifier une salle sans événement à 14h

### Cas 3 : Visualiser la charge d'un programme

**Objectif** : Voir tous les cours d'Informatique du mois

**Étapes** :
1. Aller dans **Calendrier**
2. Passer en vue **Mois**
3. Appliquer le filtre **Programme : Informatique**
4. Visualiser la répartition des cours
5. Identifier les semaines chargées

---

## ⚠️ Limitations et notes

### Événements non affichés

Les planifications **annulées** peuvent être masquées selon les paramètres de filtre.

**Pour les afficher** :
- Activer l'option "Inclure les annulées" (si disponible)
- Elles apparaîtront en rouge

### Chevauchements visuels

Si plusieurs événements ont lieu au même moment dans des salles différentes :
- Ils s'affichent côte à côte en vue Jour/Semaine
- Ils sont empilés en vue Mois

### Rafraîchissement

Le calendrier se rafraîchit automatiquement après :
- Création d'une planification
- Modification d'une planification
- Annulation/Réactivation
- Affectation/Retrait de professeur

---

## 🔧 Dépannage

### Problème : Le calendrier ne s'affiche pas

**Solutions** :
1. Rafraîchir la page (F5)
2. Vider le cache du navigateur
3. Vérifier la connexion internet
4. Essayer un autre navigateur

### Problème : Les événements ne s'affichent pas

**Solutions** :
1. Vérifier les filtres appliqués
2. Désactiver tous les filtres
3. Vérifier la période affichée (naviguer vers la bonne date)
4. Rafraîchir la page

### Problème : Impossible de cliquer sur un événement

**Solutions** :
1. Vérifier que vous êtes connecté
2. Vérifier votre rôle (RA requis)
3. Essayer de cliquer au centre de l'événement
4. Rafraîchir la page

---

## 📚 Voir aussi

- [Guide de planification](./planification.md) - Créer des planifications
- [Affectation de professeurs](./affectation-professeur.md) - Affecter un professeur
- [Manuel utilisateur complet](../USER_MANUAL.md) - Guide complet

---

**Version** : 1.0  
**Dernière mise à jour** : Avril 2026  
**Auteur** : Équipe de développement
