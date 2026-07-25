# Standardisation des statuts de planification

## Convention globale adoptée

### Valeurs techniques (DB/API) - **minuscules**
- `planned`
- `cancelled` 
- `needs_correction`

### Valeurs d'affichage (UI) - **français**
- `planned` → `Planifié`
- `cancelled` → `Annulé`
- `needs_correction` → `À corriger`

## Modifications apportées

### 1. Base de données
- **Migration 004**: Création enum `planning_status` en minuscules
- **Migration automatique**: `PLANNED` → `planned`, `CANCELLED` → `cancelled`, `TO_FIX` → `needs_correction`
- **Validation**: Échec si valeur non reconnue

### 2. Backend (Node.js/Express)
- **plannings.ts**: Schema Zod mis à jour avec valeurs en minuscules
- **assignments.ts**: Requêtes SQL utilisent `status = 'planned'`
- **Validation**: Refus de toute valeur hors enum

### 3. Frontend (React/TypeScript)
- **Types**: `Planning['status']` utilise valeurs en minuscules
- **Mapping**: `mapPlanningStatusToDisplay()` pour l'affichage FR
- **Pages mises à jour**:
  - `Schedules.tsx`: Affiche "Planifié/Annulé/À corriger"
  - `Planning.tsx`: Filtres et tableau avec valeurs FR
  - `Calendar.tsx`: Modale détails avec mapping FR

## Résultat

✅ **Un seul standard partout** : DB, backend, frontend utilisent les mêmes valeurs techniques  
✅ **UI cohérente** : Affichage français pour l'utilisateur  
✅ **Robustesse** : Enums PostgreSQL + validation Zod  
✅ **Impossibilité à casser** : Toute valeur invalide est rejetée

## Tests rapides

- ✅ Création planification → statut `planned` par défaut
- ✅ Filtrage par statut → utilise valeurs techniques
- ✅ Affichage → montre "Planifié/Annulé/À corriger"
- ✅ API → retourne seulement valeurs en minuscules
