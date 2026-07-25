# Synchronisation stricte du calendrier

## 🎯 Objectif

Garantir que le calendrier est toujours synchronisé avec la base de données et ne dépend jamais d'un state local incohérent.

## 📊 Source unique de données

### **GET /plannings** - Endpoint unique

Le calendrier charge TOUTES ses données via un seul appel API :

```sql
SELECT p.id,
       p.course_id,
       c.name as course_name,
       c.code as course_code,
       c.duration_minutes as course_duration_minutes,
       c.program as course_program,
       c.study_level as course_study_level,
       c.required_room_type as course_required_room_type,
       p.room_id,
       r2.name as room_name,
       r2.type as room_type,
       r2.capacity as room_capacity,
       p.day_date,
       p.start_time,
       p.end_time,
       p.status,
       p.created_at,
       p.created_by,
       a.id as assignment_id,
       a.professor_id,
       prof.first_name as professor_first_name,
       prof.last_name as professor_last_name,
       a.created_at as assignment_created_at
FROM plannings p
JOIN courses c ON c.id = p.course_id
JOIN rooms r2 ON r2.id = p.room_id
LEFT JOIN assignments a ON a.planning_id = p.id
LEFT JOIN professors prof ON prof.id = a.professor_id
```

### **Filtrage côté backend**

```typescript
// Support des filtres côté backend
GET /api/plannings?room_id=1&professor_id=2&date=2026-03-04
```

```sql
WHERE p.day_date = $1::date
  AND p.room_id = $2
  AND a.professor_id = $3
```

## 🔄 Rechargement forcé après mutations

### **Mutations qui déclenchent un re-fetch complet**

1. **POST /plannings** → Création planification
2. **POST /assignments** → Affectation professeur
3. **DELETE /assignments/:id** → Suppression affectation
4. **PATCH /plannings/:id** → Modification statut

### **Implémentation**

```typescript
// Après chaque mutation
const refetchCalendar = async () => {
  await refetch(); // Recharge complet depuis GET /plannings
};

// Exemple dans Schedules.tsx
const onAssign = async (planningId: string) => {
  // ... logique d'affectation
  await refetch(); // Force rechargement du calendrier
};
```

## 🚫 Exclusion des planifications annulées

### **Règle choisie** : **Exclusion côté backend**

Les planifications avec `status = 'cancelled'` ne sont **pas envoyées** au calendrier.

```sql
WHERE p.status <> 'cancelled'
```

### **Avantages**
- ✅ **Performance** : Moins de données transférées
- ✅ **Simplicité** : Pas de logique de filtrage côté frontend
- ✅ **Cohérence** : Le calendrier n'affiche que les séances actives

### **Alternative possible** (non implémentée)
- Envoyer tous les événements avec style différent (gris/barré)
- Plus complexe à maintenir

## 🎨 Règles d'affichage

### **Couleurs par statut**
- `planned` : Vert (`#00A86B`)
- `needs_correction` : Orange (`#FF6B35`)
- `cancelled` : **Non envoyé** (exclus)

### **Informations affichées**
- Titre : `{course_code} - {room_name} ({professeur})`
- Modale détails : toutes les informations complètes
- Statut : Mapping FR (`Planifié`, `À corriger`)

## 📋 Architecture technique

### **Frontend (Calendar.tsx)**

```typescript
// 1. Source unique
const refetch = useCallback(async () => {
  const plRes = await fetch(`${API_BASE_URL}/api/plannings`, { headers });
  const plRows = await plRes.json();
  
  // 2. Construction UI depuis données complètes
  const uiCourses = extraireCourses(plRows);
  const uiRooms = extraireRooms(plRows);
  const uiProfessors = extraireProfessors(plRows);
  const uiAssignments = extraireAssignments(plRows);
  
  // 3. Mise à jour state
  setCourses(uiCourses);
  setRooms(uiRooms);
  setProfessors(uiProfessors);
  setAssignments(uiAssignments);
}, [authState.token]);

// 2. Re-fetch forcé après mutations
const onAssign = async (planningId: string) => {
  await apiAssignProfessor(planningId, professorId);
  await refetch(); // Synchronisation immédiate
};
```

### **Backend (plannings.ts)**

```typescript
// GET /plannings avec tous les JOIN
planningsRouter.get('/', async (req, res) => {
  const { room_id, professor_id, date } = req.query;
  
  // Construction dynamique des filtres
  const where = buildWhereClause({ room_id, professor_id, date });
  
  const result = await pool.query(`
    SELECT p.*, c.*, r.*, a.*, prof.*
    FROM plannings p
    JOIN courses c ON c.id = p.course_id
    JOIN rooms r ON r.id = p.room_id
    LEFT JOIN assignments a ON a.planning_id = p.id
    LEFT JOIN professors prof ON prof.id = a.professor_id
    ${where}
    WHERE p.status <> 'cancelled'
    ORDER BY p.day_date ASC, p.start_time ASC
  `);
  
  return res.json(result.rows);
});
```

## 🧪 Tests de synchronisation

### **Scénario 1 : Création planification**
1. Créer planning via POST /plannings
2. **Re-fetch automatique** → Calendrier mis à jour
3. Vérification : Planning visible dans calendrier

### **Scénario 2 : Affectation professeur**
1. Affecter professeur via POST /assignments
2. **Re-fetch automatique** → Calendrier mis à jour
3. Vérification : Professeur visible dans calendrier

### **Scénario 3 : Filtrage**
1. Appliquer filtre salle/programme
2. **Re-fetch avec filtres** → Données filtrées
3. Vérification : Seuls les événements filtrés affichés

### **Scénario 4 : Annulation**
1. Annuler planning via PATCH /plannings/:id
2. **Re-fetch automatique** → Planning disparait
3. Vérification : Planning plus visible dans calendrier

## 🔒 Garanties de cohérence

- ✅ **Source unique** : Pas de state local incohérent
- ✅ **Synchronisation immédiate** : Re-fetch après chaque mutation
- ✅ **Filtrage backend** : Données cohérentes et performantes
- ✅ **Exclusion annulés** : Calendrier ne montre que les séances actives
- ✅ **Atomicité** : Chaque mutation est suivie d'un re-fetch complet

## 📈 Performance

- ✅ **Un seul appel API** au lieu de 5 appels parallèles
- ✅ **Filtrage SQL** : Moins de données transférées
- ✅ **Cache intelligent** : Re-fetch uniquement quand nécessaire
- ✅ **Lazy loading** : Chargement à la demande des filtres
