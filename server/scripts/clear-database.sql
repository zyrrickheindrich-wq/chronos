-- Script pour vider toutes les tables sauf users
-- ATTENTION: Cette opération supprime toutes les données (sauf users)

-- Désactiver temporairement les contraintes de clés étrangères
SET session_replication_role = 'replica';

-- Vider les tables dans l'ordre inverse des dépendances
TRUNCATE TABLE assignments CASCADE;
TRUNCATE TABLE plannings CASCADE;
TRUNCATE TABLE professor_availability CASCADE;
TRUNCATE TABLE professors CASCADE;
TRUNCATE TABLE rooms CASCADE;
TRUNCATE TABLE courses CASCADE;

-- Réactiver les contraintes de clés étrangères
SET session_replication_role = 'origin';

-- Réinitialiser les séquences pour que les IDs recommencent à 1
ALTER SEQUENCE assignments_id_seq RESTART WITH 1;
ALTER SEQUENCE plannings_id_seq RESTART WITH 1;
ALTER SEQUENCE professor_availability_id_seq RESTART WITH 1;
ALTER SEQUENCE professors_id_seq RESTART WITH 1;
ALTER SEQUENCE rooms_id_seq RESTART WITH 1;
ALTER SEQUENCE courses_id_seq RESTART WITH 1;

-- Afficher un message de confirmation
SELECT 'Base de données nettoyée avec succès (users préservés)' AS status;
