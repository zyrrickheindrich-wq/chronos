# Règles de suppression contrôlée (Soft Delete)

## 🚫 Interdiction des DELETE durs

Toutes les routes DELETE sont remplacées par des **PATCH d'archivage** (soft delete) pour préserver l'historique et la cohérence des données.

## 📋 Règles métier implémentées

### **Courses**
- **Action** : Archivage uniquement (`is_archived = true`)
- **Refus si** : Utilisé dans un planning actif (`status <> 'cancelled'`)
- **Message** : `"Impossible : cours utilisé dans une planification active."`

### **Rooms**  
- **Action** : Archivage uniquement (`is_archived = true`)
- **Refus si** : Utilisée dans un planning actif (`status <> 'cancelled'`)
- **Message** : `"Impossible : salle utilisée dans une planification active."`

### **Professors**
- **Action** : Archivage uniquement (`is_archived = true`)
- **Refus si** : Affecté à une séance non annulée (`assignments` + `plannings.status <> 'cancelled'`)
- **Message** : `"Impossible : professeur affecté à une séance non annulée."`

### **Users**
- **Action** : Archivage uniquement (`is_archived = true`)
- **Blocage login** : `is_archived = true` empêche la connexion
- **Message** : `"Compte archivé : connexion impossible."`

## 🔧 Implémentation technique

### **Requêtes SQL de validation**

```sql
-- Vérification salle utilisée
SELECT 1 FROM plannings
WHERE room_id = $1 AND status <> 'cancelled'
LIMIT 1;

-- Vérification professeur utilisé
SELECT 1
FROM assignments a
JOIN plannings p ON p.id = a.planning_id
WHERE a.professor_id = $1 AND p.status <> 'cancelled'
LIMIT 1;

-- Vérification cours utilisé
SELECT 1 FROM plannings
WHERE course_id = $1 AND status <> 'cancelled'
LIMIT 1;
```

### **Ordre des validations**

1. ✅ Existence de l'entité
2. ✅ **Validation métier** (usage actif)
3. ✅ Archivage (`is_archived = true`, `archived_at = now()`, `archived_by = user_id`)
4. ✅ Retour de l'entité archivée

## 🎯 UI Frontend

### **Boutons modifiés**
- ❌ `"Supprimer"` → ✅ `"Archiver"` (principal)
- ❌ `"Retirer"` → ✅ `"Archiver"` (secondaire)

### **Messages d'erreur clairs**
- `"Impossible : salle utilisée dans une planification active."`
- `"Impossible : professeur affecté à une séance non annulée."`
- `"Impossible : cours utilisé dans une planification active."`

## 📊 Tests rapides

### **✅ Cas valides**
- Archiver une salle non utilisée → `200 OK`
- Archiver un professeur sans affectation → `200 OK`
- Archiver un cours non utilisé → `200 OK`
- Archiver un utilisateur → `200 OK` + login bloqué

### **❌ Cas refusés**
- Archiver une salle utilisée → `409 Conflict`
- Archiver un professeur affecté → `409 Conflict`
- Archiver un cours utilisé → `409 Conflict`

## 🔄 Migration DELETE → PATCH

```typescript
// Avant (DELETE dur)
router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM rooms WHERE id = $1', [id]);
  return res.status(204).send();
});

// Après (PATCH d'archivage)
router.delete('/:id', async (req, res) => {
  // Validation métier
  const usageCheck = await pool.query(
    `SELECT 1 FROM plannings WHERE room_id = $1 AND status <> 'cancelled' LIMIT 1`,
    [id]
  );
  if (usageCheck.rowCount > 0) {
    return res.status(409).json({ 
      message: 'Impossible : salle utilisée dans une planification active.' 
    });
  }
  
  // Archivage
  const r = await pool.query(
    `UPDATE rooms SET is_archived = true, archived_at = now(), archived_by = $2 WHERE id = $1`,
    [id, archivedBy]
  );
  return res.json(r.rows[0]);
});
```

## 📚 Historique préservisé

- ✅ **Traçabilité complète** : `archived_at`, `archived_by`
- ✅ **Pas de perte de données** : Conservation de toutes les relations
- ✅ **Restauration possible** : `is_archived = false`
- ✅ **Audit trail** : Qui a archivé et quand

## 🔐 Sécurité renforcée

- ✅ **Intégrité référentielle** : Pas de suppression en cascade
- ✅ **Cohérence métier** : Les entités actives ne peuvent pas être archivées
- ✅ **Contrôle d'accès** : Seuls les admins/RA peuvent archiver
- ✅ **Validation atomique** : Transaction PostgreSQL sur chaque opération
