-- Migration 004: Standardiser le statut planning en minuscules

-- A) Vérifier l'état actuel de l'enum
DO $$
DECLARE
    enum_value TEXT;
BEGIN
    RAISE NOTICE '=== Valeurs actuelles de l''enum planning_status ===';
    FOR enum_value IN 
        SELECT unnest(enum_range(NULL::planning_status))
    LOOP
        RAISE NOTICE 'Valeur: %', enum_value;
    END LOOP;
    RAISE NOTICE '=== Fin des valeurs ===';
END $$;

-- B) Créer le nouvel enum en minuscules
CREATE TYPE planning_status_new AS ENUM ('planned', 'cancelled', 'needs_correction');

-- C) Mettre à jour les données existantes
UPDATE plannings 
SET status = CASE 
    WHEN status = 'PLANNED' THEN 'planned'
    WHEN status = 'CANCELLED' THEN 'cancelled'
    WHEN status = 'TO_FIX' THEN 'needs_correction'
    ELSE status
END;

-- D) Vérifier qu'il n'y a pas de valeurs invalides
DO $$
DECLARE
    invalid_planning RECORD;
    error_message TEXT;
BEGIN
    FOR invalid_planning IN 
        SELECT id, status FROM plannings 
        WHERE status NOT IN ('planned', 'cancelled', 'needs_correction')
    LOOP
        error_message := format('Statut de planification invalide dans plannings.id=%s: "%s". Valeurs autorisées: planned, cancelled, needs_correction', 
                               invalid_planning.id, invalid_planning.status);
        RAISE EXCEPTION '%', error_message;
    END LOOP;
END $$;

-- E) Convertir la colonne vers le nouvel enum
ALTER TABLE plannings ALTER COLUMN status TYPE planning_status_new USING status::planning_status_new;

-- F) Supprimer l'ancien enum et renommer le nouveau
DROP TYPE planning_status;
ALTER TYPE planning_status_new RENAME TO planning_status;

-- G) Afficher les nouvelles valeurs pour vérification
DO $$
DECLARE
    enum_value TEXT;
BEGIN
    RAISE NOTICE '=== Nouvelles valeurs de l''enum planning_status ===';
    FOR enum_value IN 
        SELECT unnest(enum_range(NULL::planning_status))
    LOOP
        RAISE NOTICE 'Valeur: %', enum_value;
    END LOOP;
    RAISE NOTICE '=== Fin des valeurs ===';
END $$;
