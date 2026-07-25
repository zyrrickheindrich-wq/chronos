# DIAGRAMMES DE SÉQUENCE - SYSTÈME DE GESTION HORAIRES

## 📝 Séquence 1: Créer une planification (sans professeur)

```
participant "RA" as RA
participant "UI Frontend" as UI
participant "PlanningsController" as Controller
participant "PlanningsService" as Service
participant "Base de données" as DB

RA -> UI: Accéder à la page "Créer une planification"
UI -> RA: Afficher le formulaire (cours, salle, date, heures)
RA -> UI: Remplir et soumettre le formulaire
UI -> Controller: POST /api/plannanning
Controller -> Service: valider les données (format, compatibilité)
Service -> DB: Vérifier la compatibilité salle/cours
DB --> Service: Compatible
Service -> DB: Vérifier l'absence de conflit salle
DB --> Service: Pas de conflit
Service -> DB: INSERT INTO plannings (status = 'planned')
DB --> Service: Planning créé
Service --> Controller: Planning retourné
Controller --> UI: 201 Created + planning
UI --> RA: Confirmation
UI --> UI: Re-fetch du calendrier
```

### Alternative: Conflit salle
```
Service -> DB: Vérifier l'absence de conflit salle
DB --> Service: Conflit détecté
Service --> Controller: 409 Conflict
Controller --> UI: 409 Conflict + message "Salle déjà utilisée"
UI --> RA: Message d'erreur
```

## 📝 Séquence 2: Affecter un professeur à une planification

```
participant "RA" as RA
participant "UI Frontend" as UI
participant "AssignmentsController" as Controller
participant "AssignmentsService" as Service
participant "Base de données" as DB

RA -> UI: Cliquer sur "Affecter" pour une planification
UI -> RA: Ouvrir la modale de sélection professeur
RA -> UI: Sélectionner un professeur
RA -> UI: Cliquer sur "Affecter"
UI -> Controller: POST /api/assignments
Controller -> Service: valider la requête (planning_id, professor_id)
Service -> DB: SELECT planning WHERE id = planning_id
DB --> Service: Planning trouvé
Service -> DB: Vérifier planning.status <> 'cancelled'
DB --> Service: Planning actif
Service -> DB: SELECT professor WHERE id = professor_id
DB --> Service: Professeur trouvé et non archivé
Service -> DB: Vérifier disponibilité professeur (professor_availability)
DB --> Service: Disponible pour la date et plage
Service -> DB: Vérifier conflit horaire professeur
DB --> Service: Pas de conflit détecté
Service -> DB: INSERT INTO assignments
DB --> Service: Affectation créée
Service --> Controller: 201 Created + assignment
Controller --> UI: Confirmation
UI --> UI: Re-fetch du calendrier
UI --> RA: Professeur affecté
```

### Alternative: Indisponible
```
Service -> DB: Vérifier disponibilité professeur
DB --> Service: Aucune disponibilité trouvée
Service --> Controller: 409 Conflict
Controller --> UI: 409 Conflict + "Professeur non disponible pour cette date/plage"
UI -> RA: Message d'erreur
```

### Alternative: Conflit horaire
```
Service -> DB: Vérifier conflit horaire professeur
DB --> Service: Conflit détecté avec autre séance
Service --> Controller: 409 Conflict
Controller --> UI: 409 Conflict + "Professeur indisponible (conflit horaire)"
UI -> RA: Message d'erreur
```

## 📝 Séquence 3: Annuler une séance

```
participant "RA" as RA
participant "UI Frontend" as UI
participant "PlanningsController" as Controller
participant "PlanningsService" as Service
participant "Base de données" as DB

RA -> UI: Cliquer sur "Annuler" pour une planification
UI -> Controller: PATCH /api/plannings/:id
Controller -> Service: valider la requête
Service -> DB: UPDATE plannings SET status = 'cancelled' WHERE id = planning_id
DB --> Service: Planning mis à jour
Service --> Controller: 200 OK + planning
Controller --> UI: Confirmation
UI --> UI: Re-fetch du calendrier
UI --> RA: Séance annulée
```

## 🔄 Séquence 4: Re-fetch automatique après mutation

```
participant "UI Frontend" as UI
participant "API" as API

UI -> API: POST /api/plannanning (création)
API --> UI: 201 Created
UI -> UI: Re-fetch complet depuis GET /api/plannings
UI -> UI: Événements calendrier mis à jour

UI -> API: POST /api/assignments (affectation)
API --> UI: 201 Created
UI -> UI: Re-fetch complet depuis GET /api/plannings
UI -> UI: Événements calendrier mis à jour

UI -> API: DELETE /api/assignments/:id (retrait affectation)
API --> UI: 204 No Content
UI -> UI: Re-fetch complet depuis GET /api/plannings
UI -> UI: Événements calendrier mis à jour

UI -> API: PATCH /api/plannings/:id (annulation)
API --> UI: 200 OK
UI -> UI: Re-fetch complet depuis GET /api/plannings
UI -> UI: Événements calendrier mis à jour
```

## 🔗 Architecture des contrôleurs

### PlanningsController
```typescript
// POST /api/plannings
router.post('/', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  // 1. Validation des données
  const parsed = CreatePlanningSchema.safeParse(req.body);
  
  // 2. Vérification compatibilité salle/cours
  const compatibility = await client.query(
    `SELECT 1 FROM courses c JOIN rooms r ON r.type = c.required_room_type
     WHERE c.id = $1 AND r.id = $2`,
    [courseId, roomId]
  );
  
  // 3. Vérification conflit salle
  const conflict = await client.query(
    `SELECT 1 FROM plannings 
     WHERE room_id = $1 AND day_date = $2 
       AND start_time < $3 AND end_time > $4
       AND status = 'planned'`,
    [roomId, date, startTime, endTime]
  );
  
  // 4. Création planning
  const result = await client.query(
    `INSERT INTO plannings (course_id, room_id, day_date, start_time, end_time, status, created_by)
     VALUES ($1, $2, $3, $4, $5, 'planned', $6)
     RETURNING *`,
    [courseId, roomId, date, startTime, endTime, userId]
  );
  
  return res.status(201).json(result.rows[0]);
});
```

### AssignmentsController
```typescript
// POST /api/assignments
router.post('/', requireAuth, requireRole(['admin', 'ra']), async (req, res) => {
  const { planningId, professorId } = req.body;
  
  // 1. Validation planning actif
  const planning = await client.query(
    `SELECT * FROM plannings WHERE id = $1 AND status <> 'cancelled'`,
    [planningId]
  );
  
  // 2. Validation professeur non archivé
  const professor = await client.query(
    `SELECT * FROM professors WHERE id = $1 AND is_archived = false`,
    [professorId]
  );
  
  // 3. Validation disponibilité
  const availability = await client.query(
    `SELECT 1 FROM professor_availability pa
     JOIN plannings p ON p.id = $1
     WHERE pa.professor_id = $2 AND pa.day_date = p.day_date
       AND pa.start_time <= p.start_time AND pa.end_time >= p.end_time`,
    [planningId, professorId]
  );
  
  // 4. Validation conflit horaire
  const conflict = await client.query(
    `SELECT 1 FROM assignments a2
     JOIN plannings p2 ON p2.id = a2.planning_id
     JOIN plannings p1 ON p1.id = $1
     WHERE a2.professor_id = $2 AND p2.day_date = p1.day_date
       AND p2.status <> 'cancelled' AND p1.status <> 'cancelled'
       AND (p2.start_time < p1.end_time) AND (p1.start_time < p2.end_time)`,
    [planningId, professorId]
  );
  
  // 5. Création affectation
  const result = await client.query(
    `INSERT INTO assignments (planning_id, professor_id, created_by)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [planningId, professorId, userId]
  );
  
  return res.status(201).json(result.rows[0]);
});
```

## 📊 Points clés de l'architecture

### Source unique de données
- Le calendrier charge TOUTES ses données via **GET /plannings** avec tous les JOIN
- Pas de state local incohérent possible
- Re-fetch forcé après chaque mutation

### Validation atomique
- Chaque mutation est encapsulée dans une transaction PostgreSQL
- Validation complète avant modification
- Rollback immédiat en cas d'erreur

### Synchronisation immédiate
- Après chaque POST/DELETE/PATCH, le calendrier fait un re-fetch complet
- Garantit que l'affichage est toujours synchronisé avec la base de données
- Pas de risque de désynchronisation
