# Planification d'un cours

## 📋 Objectif

La fonctionnalité de planification permet d'associer un cours à une salle, une date et un créneau horaire.

---

## 🎯 Accès

**Deux façons d'accéder** :
1. Depuis le **Dashboard** → Cliquer sur **"Créer une séance"**
2. Depuis le menu **Planifications** → Cliquer sur **"Créer"**

---

## 📝 Étapes de création

### 1. Sélectionner un cours

- Liste déroulante des cours actifs
- Affichage : **Code - Nom** (ex: INFO101 - Programmation Web)
- Seuls les cours non archivés sont affichés

### 2. Sélectionner une salle

- Liste **filtrée automatiquement** selon le type requis par le cours
- Si le cours requiert un **Labo**, seuls les labos sont affichés
- Si le cours requiert une **Classe**, seules les classes sont affichées
- Affichage : **Nom (Type, Capacité)** (ex: Salle A101 (Classe, 30))

### 3. Définir la date

- Sélecteur de date
- Format : **AAAA-MM-JJ** (ex: 2026-03-24)
- Possibilité de planifier dans le passé ou le futur

### 4. Définir l'heure de début

- Format : **HH:MM** en 24h (ex: 09:00)
- Validation : doit être une heure valide

### 5. Définir l'heure de fin

- Format : **HH:MM** en 24h (ex: 11:00)
- ⚠️ **Important** : Doit être après l'heure de début

### 6. Choisir le statut (optionnel)

Options disponibles :
- **Planifié** (par défaut) - Séance confirmée
- **À corriger** - Nécessite une révision
- **Annulé** - Séance annulée

### 7. Enregistrer

- Cliquer sur **"Créer la planification"**
- Le système effectue les validations automatiques
- Si tout est OK, la planification est créée

---

## ✅ Validations automatiques

Le système vérifie automatiquement plusieurs règles avant de créer la planification :

### 1. Compatibilité salle/cours

**Règle** : Le type de salle doit correspondre au type requis par le cours.

**Exemple** :
```
Cours "Programmation Web" requiert un LABO
→ Seules les salles de type "LABO" sont proposées
→ Impossible de sélectionner une salle de type "CLASSE"
```

### 2. Conflit de salle

**Règle** : Une salle ne peut pas être réservée deux fois au même moment.

**Algorithme de détection** :
```
Deux créneaux A et B se chevauchent si :
(start_A < end_B) ET (start_B < end_A)
```

**Exemple de conflit** :
```
Planification existante : Salle A101 de 09:00 à 11:00
Nouvelle planification : Salle A101 de 10:00 à 12:00
→ CONFLIT détecté (chevauchement de 10:00 à 11:00)
```

**Exemple sans conflit** :
```
Planification existante : Salle A101 de 09:00 à 11:00
Nouvelle planification : Salle A101 de 11:00 à 13:00
→ PAS de conflit (créneaux consécutifs)
```

### 3. Horaires valides

**Règle** : L'heure de fin doit être après l'heure de début.

**Exemple valide** :
```
Début : 09:00
Fin : 11:00
→ Validation OK (11:00 > 09:00)
```

**Exemple invalide** :
```
Début : 11:00
Fin : 09:00
→ Erreur : "L'heure de fin doit être après l'heure de début"
```

---

## ❌ Messages d'erreur possibles

| Erreur | Signification | Solution |
|--------|---------------|----------|
| **"Conflit de salle : créneau déjà occupé"** | La salle est déjà réservée sur ce créneau | Choisir une autre salle OU un autre horaire |
| **"Salle incompatible avec le type de cours"** | Le type de salle ne correspond pas | Choisir une salle du bon type (Classe/Labo) |
| **"L'heure de fin doit être après l'heure de début"** | Horaires invalides | Corriger les horaires |
| **"Cours introuvable ou archivé"** | Le cours n'existe plus | Choisir un cours actif |
| **"Salle introuvable ou archivée"** | La salle n'existe plus | Choisir une salle active |

---

## 📊 Résultat

### Si toutes les validations passent

1. La planification est **créée** dans la base de données
2. Un message de succès s'affiche : **"Planification créée avec succès"**
3. La planification apparaît dans le **calendrier**
4. Le statut est **"Planifié"** (vert dans le calendrier)
5. La salle est **réservée** pour ce créneau
6. Vous pouvez maintenant **affecter un professeur**

### Si une validation échoue

1. Un message d'erreur s'affiche
2. Le formulaire reste ouvert
3. Vous pouvez corriger les informations
4. Réessayer la création

---

## 🔄 Modifier une planification

### Accès

1. Aller dans **Planifications** ou cliquer sur l'événement dans le **Calendrier**
2. Cliquer sur l'icône **✏️ Modifier**

### Modifications possibles

- Changer le cours
- Changer la salle
- Changer la date
- Changer les horaires
- Changer le statut

### Validations

Les **mêmes validations** qu'à la création s'appliquent :
- Compatibilité salle/cours
- Conflit de salle
- Horaires valides

**Particularité** : La planification actuelle est **exclue** de la vérification de conflits.

---

## 🗑️ Supprimer une planification

### Différence entre Annuler et Supprimer

| Action | Effet | Réversible |
|--------|-------|------------|
| **Annuler** | Change le statut à "CANCELLED", reste visible en rouge | ✅ Oui (réactivation possible) |
| **Supprimer** | Suppression définitive de la base de données | ❌ Non (irréversible) |

### Annuler une planification

1. Cliquer sur la planification
2. Cliquer sur **❌ Annuler**
3. Confirmer
4. **Effet** :
   - Statut passe à "CANCELLED"
   - Apparaît en rouge dans le calendrier
   - Libère la salle et le professeur
   - Peut être réactivée plus tard

### Supprimer une planification

⚠️ **Action irréversible**

1. Cliquer sur la planification
2. Cliquer sur **🗑️ Supprimer**
3. Confirmer la suppression
4. **Effet** :
   - Suppression définitive
   - Disparaît du calendrier
   - Affectation professeur supprimée
   - Pas de retour possible

---

## ✅ Réactiver une planification annulée

### Prérequis

- Planification avec statut "CANCELLED"

### Étapes

1. Trouver la planification annulée (filtre "Inclure annulées")
2. Cliquer sur **✅ Réactiver**
3. Le système vérifie qu'il n'y a **pas de nouveau conflit**
4. Si OK, statut repasse à "PLANNED"

### Cas d'échec

La réactivation peut échouer si :
- ❌ La salle est maintenant occupée sur ce créneau
- ❌ Le professeur est maintenant affecté ailleurs
- ❌ La salle a été archivée
- ❌ Le cours a été archivé

---

## 💡 Conseils et bonnes pratiques

### Planifier à l'avance

- Planifiez plusieurs semaines à l'avance
- Vérifiez la disponibilité des salles dans le calendrier
- Définissez les disponibilités des professeurs avant de planifier

### Éviter les conflits

- Utilisez la vue **Calendrier** pour visualiser les créneaux occupés
- Filtrez par **salle** pour voir toutes ses réservations
- Créez des planifications consécutives plutôt que chevauchantes

### Utiliser les statuts

- **Planifié** : Séance confirmée et prête
- **À corriger** : Séance nécessitant une révision (ex: salle temporaire)
- **Annulé** : Séance annulée mais conservée pour historique

### Vérifier avant de supprimer

- Préférez **Annuler** plutôt que **Supprimer**
- La suppression est **irréversible**
- L'annulation permet de conserver l'historique

---

## 📚 Voir aussi

- [Guide du calendrier](./calendrier.md) - Visualiser les planifications
- [Affectation de professeurs](./affectation-professeur.md) - Affecter un professeur
- [Gestion des salles](./gestion-salles.md) - Créer et gérer les salles
- [Gestion des cours](./gestion-cours.md) - Créer et gérer les cours

---

**Version** : 1.0  
**Dernière mise à jour** : Avril 2026  
**Auteur** : Équipe de développement
