-- Ajouter la colonne created_by si elle n'existe pas
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS created_by bigint references users(id) on delete restrict;
