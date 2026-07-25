# DIAGRAMME DE CLASSES - SYSTÈME DE GESTION HORAIRES

## 📋 Entités principales

### User
```typescript
class User {
  +id: string                    // UUID
  +username: string              // Nom d'utilisateur unique
  +email: string                 // Email
  +firstName: string              // Prénom
  +lastName: string               // Nom
  +role: 'admin' | 'ra'          // Rôle
  +isArchived: boolean           // Archivé (soft delete)
  +archivedAt?: Date             // Date d'archivage
  +archivedBy?: string           // ID utilisateur qui a archivé
}
```

### Course
```typescript
class Course {
  +id: string                    // UUID
  +name: string                  // Nom du cours
  +code: string                  // Code unique
  +duration: number               // Durée en minutes
  +program: string               // Programme d'études
  +studyLevel: string             // Niveau d'étude
  +requiredRoomType: 'classe' | 'labo'  // Type de salle requis
  +isArchived: boolean           // Archivé
}
```

### Room
```typescript
class Room {
  +id: string                    // UUID
  +name: string                  // Nom de la salle
  +type: 'classe' | 'labo'        // Type de salle
  +capacity: number              // Capacité
  +isArchived: boolean           // Archivé
}
```

### Professor
```typescript
class Professor {
  +id: string                    // UUID
  +firstName: string              // Prénom
  +lastName: string               // Nom
  +email: string                 // Email
  +specialty: string             // Spécialité
  +isArchived: boolean           // Archivé
}
```

### Planning
```typescript
class Planning {
  +id: string                    // UUID
  +courseId: string              // FK vers Course
  +roomId: string                // FK vers Room
  +date: Date                    // Date de la séance
  +startTime: string              // Heure de début
  +endTime: string                // Heure de fin
  +status: 'planned' | 'cancelled' | 'needs_correction'  // Statut
  +createdAt: Date                // Date de création
  +updatedAt: Date                // Date de modification
}
```

### Assignment (Affectation)
```typescript
class Assignment {
  +id: string                    // UUID
  +planningId: string             // FK vers Planning (UNIQUE)
  +professorId: string             // FK vers Professor
  +assignedAt: Date               // Date d'affectation
  +assignedBy: string              // ID utilisateur qui a affecté
}
```

### ProfessorAvailability
```typescript
class ProfessorAvailability {
  +id: string                    // UUID
  +professorId: string             // FK vers Professor
  +dayDate: Date                 // Date précise de disponibilité
  +startTime: string              // Heure de début
  +endTime: string                // Heure de fin
}
```

## 🔗 Relations entre classes

### Relations principales
```
User 1 -- 0..* Planning (created_by)
Course 1 -- 0..* Planning (course_id)
Room 1 -- 0..* Planning (room_id)
Planning 1 -- 0..1 Assignment (planning_id UNIQUE)
Professor 1 -- 0..* Assignment (professor_id)
Professor 1 -- 0..* ProfessorAvailability (professor_id)
```

### Contraintes
- `Assignment.planning_id` est UNIQUE (0..1 professeur par planning)
- `Planning.status` ∈ {'planned', 'cancelled', 'needs_correction'}
- `Course.requiredRoomType` ∈ {'classe', 'labo'}
- `Room.type` ∈ {'classe', 'labo'}

## 📊 Règles métier

### Affectation professeur
- Une planification peut avoir **0 ou 1** professeur affecté
- La disponibilité est vérifiée par **date précise** (pas par jour de semaine)
- Le conflit horaire est détecté : `(p2.start_time < p1.end_time) AND (p1.start_time < p2.end_time)`

### Archivage (Soft Delete)
- Les entités actives utilisées ne peuvent pas être archivées
- L'historique est préservé avec `archived_at` et `archived_by`
- Les utilisateurs archivés ne peuvent plus se connecter

### Statuts de planification
- `planned` : Séance active, peut être affectée
- `cancelled` : Séance annulée, exclue du calendrier
- `needs_correction` : Séance nécessitant une correction
