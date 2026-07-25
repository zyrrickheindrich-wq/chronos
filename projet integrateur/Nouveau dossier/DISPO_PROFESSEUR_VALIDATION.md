# Validation de disponibilité professeur implémentée

## Validation ajoutée dans POST /assignments

### Requête SQL de vérification de disponibilité

```sql
SELECT 1
FROM professor_availability pa
JOIN plannings p1 ON p1.id = $planning_id
WHERE pa.professor_id = $professor_id
  AND pa.day_date = p1.day_date
  AND pa.start_time <= p1.start_time
  AND pa.end_time >= p1.end_time
LIMIT 1;
```

### Logique de validation

1. **Date exacte** : `pa.day_date = p1.day_date`
2. **Couverture complète** : Le créneau de planning doit être **entièrement contenu** dans la disponibilité
   - `pa.start_time <= p1.start_time` (disponibilité commence avant ou au même moment)
   - `pa.end_time >= p1.end_time` (disponibilité finit après ou au même moment)

### Ordre des validations dans POST /assignments

1. ✅ Planification existe et non annulée
2. ✅ Professeur existe et non archivé  
3. ✅ Pas de double affectation
4. ✅ **DISPONIBILITÉ PROFESSEUR** (nouveau)
5. ✅ Anti-chevauchement avec autres affectations

### Ordre des validations dans PUT /assignments

1. ✅ Affectation existe
2. ✅ Si même professeur → early return
3. ✅ Planification existe et non annulée
4. ✅ Professeur existe et non archivé
5. ✅ **DISPONIBILITÉ PROFESSEUR** (nouveau)
6. ✅ Anti-chevauchement avec autres affectations
7. ✅ Mise à jour de l'affectation

## Messages d'erreur

- `409 Conflict` : `"Professeur non disponible pour cette date/plage."`

## Tests rapides

### Scénario 1 : Disponibilité exacte
- **Disponibilité** : 08:00–12:00 le 2026-03-03
- **Planning** : 10:00–11:00 le 2026-03-03
- **Résultat** : ✅ `201 Created` (entièrement contenu)

### Scénario 2 : Dépassement
- **Disponibilité** : 08:00–12:00 le 2026-03-03
- **Planning** : 11:00–13:00 le 2026-03-03
- **Résultat** : ❌ `409 Conflict` (dépasse 12:00)

### Scénario 3 : Pas de disponibilité
- **Disponibilité** : Aucune pour le 2026-03-03
- **Planning** : 10:00–11:00 le 2026-03-03
- **Résultat** : ❌ `409 Conflict`

### Scénario 4 : Jours différents
- **Disponibilité** : 08:00–12:00 le 2026-03-03
- **Planning** : 10:00–11:00 le 2026-03-04
- **Résultat** : ❌ `409 Conflict` (jours différents)

## Documentation à aligner

### Dans README.md

```markdown
## Disponibilités professeurs

Les disponibilités professeurs sont enregistrées par **date précise** (`day_date`) et **plage horaire**, puis utilisées pour valider toute affectation.

### Table professor_availability

- `professor_id` : UUID du professeur
- `day_date` : DATE précise (ex: 2026-03-03)
- `start_time` : TIME (ex: 08:00)
- `end_time` : TIME (ex: 12:00)

### Règle de validation

Une affectation est valide uniquement si le créneau horaire de la planification est **entièrement contenu** dans une disponibilité enregistrée pour la même date.
```
