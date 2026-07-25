# Test d'anti-chevauchement professeur

## Scénario de test

### 1. Créer deux planifications qui se chevauchent

**Planning A** : 10:00–12:00
```bash
POST /api/plannings
{
  "courseId": 1,
  "roomId": 1,
  "date": "2026-03-04",
  "startTime": "10:00",
  "endTime": "12:00"
}
```

**Planning B** : 11:00–13:00 (même date, chevauchement)
```bash
POST /api/plannings
{
  "courseId": 2,
  "roomId": 2,
  "date": "2026-03-04",
  "startTime": "11:00",
  "endTime": "13:00"
}
```

### 2. Affecter Professeur X au Planning A

```bash
POST /api/assignments
{
  "planningId": 1,
  "professorId": 1
}
```

**Résultat attendu** : ✅ `201 Created`

### 3. Tenter d'affecter le même Professeur X au Planning B

```bash
POST /api/assignments
{
  "planningId": 2,
  "professorId": 1
}
```

**Résultat attendu** : ❌ `409 Conflict`
```json
{
  "message": "Professeur indisponible (conflit horaire)."
}
```

## Validation SQL implémentée

La requête de détection de conflit :

```sql
SELECT 1
FROM assignments a2
JOIN plannings p2 ON p2.id = a2.planning_id
JOIN plannings p1 ON p1.id = $planning_id
WHERE a2.professor_id = $professor_id
  AND p2.day_date = p1.day_date
  AND p2.status <> 'cancelled'
  AND p1.status <> 'cancelled'
  AND (p2.start_time < p1.end_time AND p1.start_time < p2.end_time)
LIMIT 1;
```

## Validations effectuées

1. ✅ **Planification existe** : `p1.id = $planning_id`
2. ✅ **Planification non annulée** : `p1.status <> 'cancelled'`
3. ✅ **Professeur existe** : `pr.id = $professor_id`
4. ✅ **Professeur non archivé** : `pr.is_archived = false`
5. ✅ **Anti-chevauchement** : Requête SQL unique
6. ✅ **Pas de double affectation** : `assignments.planning_id` unique
7. ✅ **Transaction** : `BEGIN`/`COMMIT`/`ROLLBACK`

## Cas de test supplémentaires

### Cas 1 : Planifications qui ne se chevauchent pas
- Planning A : 10:00–12:00
- Planning B : 13:00–15:00
- **Résultat** : ✅ Les deux affectations doivent réussir

### Cas 2 : Même professeur, jours différents
- Planning A : 2026-03-04, 10:00–12:00
- Planning B : 2026-03-05, 10:00–12:00
- **Résultat** : ✅ Les deux affectations doivent réussir

### Cas 3 : Planification annulée
- Planning A : 10:00–12:00, status = 'cancelled'
- Planning B : 11:00–13:00, status = 'planned'
- **Résultat** : ✅ Affectation à B doit réussir (A est annulée)

### Cas 4 : Professeur archivé
- Professeur X : `is_archived = true`
- **Résultat** : ❌ `409 Conflict` "Professeur archivé : affectation impossible."

## Sécurité anti race condition

Toutes les opérations utilisent :
- **Transaction PostgreSQL** : `BEGIN`/`COMMIT`/`ROLLBACK`
- **Validation atomique** : Requête SQL unique
- **Isolation** : Par défaut `READ COMMITTED`

Pour une isolation maximale (optionnel) :
```sql
BEGIN ISOLATION LEVEL SERIALIZABLE;
```
