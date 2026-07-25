-- Migration 002: Normaliser les types de salles avec des enums PostgreSQL

-- A) Créer l'enum pour les types de salles
CREATE TYPE room_type_enum AS ENUM ('classe', 'labo');

-- B) Nettoyer et normaliser les données existantes
-- Mettre tout en minuscules et mapper les variantes connues
UPDATE rooms 
SET type = CASE 
    WHEN LOWER(TRIM(type)) IN ('classe', 'class', 'salle', 'cours', 'classroom') THEN 'classe'
    WHEN LOWER(TRIM(type)) IN ('labo', 'lab', 'laboratoire', 'laboratory') THEN 'labo'
    ELSE LOWER(TRIM(type))
END;

UPDATE courses 
SET required_room_type = CASE 
    WHEN LOWER(TRIM(required_room_type)) IN ('classe', 'class', 'salle', 'cours', 'classroom') THEN 'classe'
    WHEN LOWER(TRIM(required_room_type)) IN ('labo', 'lab', 'laboratoire', 'laboratory') THEN 'labo'
    ELSE LOWER(TRIM(required_room_type))
END;

-- C) Vérifier qu'il n'y a pas de valeurs invalides
DO $$
DECLARE
    invalid_room RECORD;
    invalid_course RECORD;
    error_message TEXT;
BEGIN
    -- Vérifier les rooms
    FOR invalid_room IN 
        SELECT id, name, type FROM rooms 
        WHERE type NOT IN ('classe', 'labo')
    LOOP
        error_message := format('Type de salle invalide dans rooms.id=%s (%s): "%s". Valeurs autorisées: classe, labo', 
                               invalid_room.id, invalid_room.name, invalid_room.type);
        RAISE EXCEPTION '%', error_message;
    END LOOP;
    
    -- Vérifier les courses
    FOR invalid_course IN 
        SELECT id, code, required_room_type FROM courses 
        WHERE required_room_type NOT IN ('classe', 'labo')
    LOOP
        error_message := format('Type de salle requis invalide dans courses.id=%s (%s): "%s". Valeurs autorisées: classe, labo', 
                               invalid_course.id, invalid_course.code, invalid_course.required_room_type);
        RAISE EXCEPTION '%', error_message;
    END LOOP;
END $$;

-- D) Convertir les colonnes vers l'enum
ALTER TABLE rooms ALTER COLUMN type TYPE room_type_enum USING type::room_type_enum;
ALTER TABLE courses ALTER COLUMN required_room_type TYPE room_type_enum USING required_room_type::room_type_enum;

-- E) Créer l'enum pour le statut de planification (si n'existe pas déjà)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'planning_status') THEN
        CREATE TYPE planning_status AS ENUM ('PLANNED', 'CANCELLED', 'TO_FIX');
    END IF;
END $$;

-- F) Mettre à jour la colonne status pour utiliser l'enum
ALTER TABLE plannings ALTER COLUMN status TYPE planning_status USING status::planning_status;

-- G) Afficher les valeurs de l'enum planning_status pour vérification
DO $$
DECLARE
    enum_value TEXT;
BEGIN
    RAISE NOTICE '=== Valeurs de l''enum planning_status ===';
    FOR enum_value IN 
        SELECT unnest(enum_range(NULL::planning_status))
    LOOP
        RAISE NOTICE 'Valeur: %', enum_value;
    END LOOP;
    RAISE NOTICE '=== Fin des valeurs ===';
END $$;
