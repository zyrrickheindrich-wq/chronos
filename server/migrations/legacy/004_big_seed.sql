-- 004_big_seed.sql
-- Jeu de données massif pour tests de charge et affichage
-- 15 cours, 25 salles, 20 profs, 150 planifications (3 mois)

-- 1) Salles (25)
INSERT INTO rooms (name, type, capacity) VALUES
('A101', 'classe', 30),
('A102', 'classe', 30),
('A103', 'classe', 30),
('A104', 'classe', 30),
('A105', 'classe', 30),
('B201', 'classe', 25),
('B202', 'classe', 25),
('B203', 'classe', 25),
('B204', 'classe', 25),
('B205', 'classe', 25),
('C301', 'classe', 35),
('C302', 'classe', 35),
('C303', 'classe', 35),
('C304', 'classe', 35),
('C305', 'classe', 35),
('LAB001', 'labo', 20),
('LAB002', 'labo', 20),
('LAB003', 'labo', 20),
('LAB004', 'labo', 20),
('LAB005', 'labo', 20),
('D401', 'classe', 40),
('D402', 'classe', 40),
('D403', 'classe', 40),
('AMPH1', 'classe', 100),
('AMPH2', 'classe', 120);

-- 2) Cours (15)
INSERT INTO courses (name, code, duration_minutes, required_room_type, program, study_level) VALUES
('Introduction à la programmation', 'INF101', 90, 'classe', 'Techniques de l''informatique', '1'),
('Structures de données', 'INF102', 90, 'classe', 'Techniques de l''informatique', '2'),
('Bases de données', 'INF103', 90, 'labo', 'Techniques de l''informatique', '2'),
('Développement web', 'INF104', 90, 'labo', 'Techniques de l''informatique', '3'),
('Algorithmique', 'INF105', 90, 'classe', 'Techniques de l''informatique', '2'),
('Réseaux informatiques', 'INF106', 90, 'labo', 'Techniques de l''informatique', '3'),
('Gestion de projet', 'GIN201', 90, 'classe', 'Gestion', '2'),
('Comptabilité financière', 'GIN202', 90, 'classe', 'Gestion', '1'),
('Marketing digital', 'GIN203', 90, 'classe', 'Gestion', '3'),
('Analyse financière', 'GIN204', 90, 'classe', 'Gestion', '2'),
('Droit des affaires', 'DRO101', 90, 'classe', 'Droit', '1'),
('Droit civil', 'DRO102', 90, 'classe', 'Droit', '2'),
('Sciences humaines', 'SHU101', 90, 'classe', 'Sciences humaines', '1'),
('Méthodologie de recherche', 'SHU102', 90, 'classe', 'Sciences humaines', '2'),
('Philosophie', 'SHU103', 90, 'classe', 'Sciences humaines', '1');

-- 3) Professeurs (20)
INSERT INTO professors (first_name, last_name, email, specialty) VALUES
('Alice', 'Martin', 'alice.martin@collegecite.ca', 'Programmation'),
('Bob', 'Tremblay', 'bob.tremblay@collegecite.ca', 'Réseaux'),
('Caroline', 'Gagnon', 'caroline.gagnon@collegecite.ca', 'Bases de données'),
('David', 'Roy', 'david.roy@collegecite.ca', 'Développement web'),
('Élise', 'Bouchard', 'elise.bouchard@collegecite.ca', 'Algorithmique'),
('François', 'Côté', 'francois.cote@collegecite.ca', 'Gestion'),
('Geneviève', 'Pelletier', 'genevieve.pelletier@collegecite.ca', 'Comptabilité'),
('Hugo', 'Lévesque', 'hugo.levesque@collegecite.ca', 'Marketing'),
('Isabelle', 'Morin', 'isabelle.morin@collegecite.ca', 'Droit'),
('Jean', 'Gagné', 'jean.gagne@collegecite.ca', 'Sciences humaines'),
('Karine', 'Bélanger', 'karine.belanger@collegecite.ca', 'Programmation'),
('Luc', 'Fortin', 'luc.fortin@collegecite.ca', 'Réseaux'),
('Marie', 'Groulx', 'marie.groulx@collegecite.ca', 'Bases de données'),
('Nicolas', 'Caron', 'nicolas.caron@collegecite.ca', 'Développement web'),
('Olivier', 'Demers', 'olivier.demers@collegecite.ca', 'Algorithmique'),
('Patricia', 'Bérubé', 'patricia.berube@collegecite.ca', 'Gestion'),
('Richard', 'St-Jean', 'richard.stjean@collegecite.ca', 'Comptabilité'),
('Sophie', 'Poirier', 'sophie.poirier@collegecite.ca', 'Marketing'),
('Thomas', 'Lambert', 'thomas.lambert@collegecite.ca', 'Droit'),
('Valérie', 'Gauthier', 'valerie.gauthier@collegecite.ca', 'Sciences humaines')
ON CONFLICT (email) DO NOTHING;

-- 4) Disponibilités professeurs (3-4 jours par prof, 2-3 créneaux par jour)
DO $$
DECLARE
    prof RECORD;
    day_offset INTEGER;
    start_time TIME;
    end_time TIME;
BEGIN
    FOR prof IN SELECT id FROM professors LOOP
        FOR day_offset IN 0..6 LOOP
            -- 70% de chance d'être disponible un jour donné
            IF random() < 0.7 THEN
                -- Matin (8h-12h)
                start_time := '08:00'::TIME + (random() * 2 * INTERVAL '1 hour');
                end_time := start_time + (1.5 + random() * 0.5) * INTERVAL '1 hour';
                
                INSERT INTO professor_availability (professor_id, day_date, start_time, end_time)
                VALUES (prof.id, CURRENT_DATE + day_offset * INTERVAL '1 day', start_time, end_time)
                ON CONFLICT DO NOTHING;
                
                -- Après-midi (13h-17h)
                IF random() < 0.6 THEN
                    start_time := '13:00'::TIME + (random() * 2 * INTERVAL '1 hour');
                    end_time := start_time + (1.5 + random() * 0.5) * INTERVAL '1 hour';
                    
                    INSERT INTO professor_availability (professor_id, day_date, start_time, end_time)
                    VALUES (prof.id, CURRENT_DATE + day_offset * INTERVAL '1 day', start_time, end_time)
                    ON CONFLICT DO NOTHING;
                END IF;
            END IF;
        END LOOP;
    END LOOP;
END $$;

-- 5) Planifications massives (150 sur ~3 mois)
DO $$
DECLARE
    planning_id BIGINT;
    course_id BIGINT;
    room_id BIGINT;
    day_date DATE;
    start_time TIME;
    end_time TIME;
    status TEXT;
    i INTEGER;
BEGIN
    -- Générer 150 planifications
    FOR i IN 1..150 LOOP
        -- Choisir un cours au hasard
        SELECT id INTO course_id FROM courses ORDER BY random() LIMIT 1;
        
        -- Choisir une salle compatible
        SELECT r.id INTO room_id 
        FROM rooms r 
        JOIN courses c ON c.id = course_id 
        WHERE r.type = c.required_room_type 
        ORDER BY random() LIMIT 1;
        
        -- Date dans les 3 prochains mois
        day_date := CURRENT_DATE + (random() * 90)::INTEGER * INTERVAL '1 day';
        
        -- Heure entre 8h et 17h
        start_time := '08:00'::TIME + (random() * 9 * INTERVAL '1 hour');
        end_time := start_time + (1.5 + random() * 0.5) * INTERVAL '1 hour';
        
        -- 80% PLANNED, 15% CANCELLED, 5% TO_FIX
        status := CASE 
            WHEN random() < 0.8 THEN 'PLANNED'
            WHEN random() < 0.95 THEN 'CANCELLED'
            ELSE 'TO_FIX'
        END;
        
        INSERT INTO plannings (course_id, room_id, day_date, start_time, end_time, status, created_by)
        VALUES (course_id, room_id, day_date, start_time, end_time, status, 1);
    END LOOP;
END $$;

-- 6) Affectations (80% des planifications non annulées)
DO $$
DECLARE
    planning RECORD;
    professor_id BIGINT;
BEGIN
    FOR planning IN 
        SELECT id, day_date, start_time, end_time 
        FROM plannings 
        WHERE status = 'PLANNED' 
        ORDER BY random() 
        LIMIT 120
    LOOP
        -- Choisir un prof disponible
        SELECT pa.professor_id INTO professor_id
        FROM professor_availability pa
        WHERE pa.day_date = planning.day_date
          AND pa.start_time <= planning.start_time
          AND pa.end_time >= planning.end_time
        ORDER BY random()
        LIMIT 1;
        
        IF professor_id IS NOT NULL THEN
            INSERT INTO assignments (planning_id, professor_id, created_by)
            VALUES (planning.id, professor_id, 1)
            ON CONFLICT (planning_id) DO NOTHING;
        END IF;
    END LOOP;
END $$;

-- 7) Statistiques
DO $$
DECLARE
    users_count INTEGER;
    courses_count INTEGER;
    rooms_count INTEGER;
    professors_count INTEGER;
    plannings_count INTEGER;
    assignments_count INTEGER;
    availabilities_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO users_count FROM users;
    SELECT COUNT(*) INTO courses_count FROM courses;
    SELECT COUNT(*) INTO rooms_count FROM rooms;
    SELECT COUNT(*) INTO professors_count FROM professors;
    SELECT COUNT(*) INTO plannings_count FROM plannings;
    SELECT COUNT(*) INTO assignments_count FROM assignments;
    SELECT COUNT(*) INTO availabilities_count FROM professor_availability;
    
    RAISE NOTICE '=== Big Seed Statistics ===';
    RAISE NOTICE 'Users: %', users_count;
    RAISE NOTICE 'Courses: %', courses_count;
    RAISE NOTICE 'Rooms: %', rooms_count;
    RAISE NOTICE 'Professors: %', professors_count;
    RAISE NOTICE 'Plannings: %', plannings_count;
    RAISE NOTICE 'Assignments: %', assignments_count;
    RAISE NOTICE 'Availabilities: %', availabilities_count;
    RAISE NOTICE '=== End Big Seed ===';
END $$;
