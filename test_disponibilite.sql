-- Test de validation de disponibilité professeur

-- 1. Insérer un professeur test
INSERT INTO professors (id, first_name, last_name, email, specialty, is_archived)
VALUES ('550e8400-e29b-41d4-a716-446655440000', 'Test', 'Professeur', 'test@college.ca', 'Math', false)
ON CONFLICT DO NOTHING;

-- 2. Insérer une disponibilité pour le 2026-03-03 de 08:00 à 12:00
INSERT INTO professor_availability (id, professor_id, date, start_time, end_time)
VALUES ('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', '2026-03-03', '08:00', '12:00')
ON CONFLICT DO NOTHING;

-- 3. Insérer une planification de 10:00 à 11:00 le 2026-03-03
INSERT INTO plannings (id, course_id, room_id, day_date, start_time, end_time, status, created_at, created_by)
VALUES ('550e8400-e29b-41d4-a716-446655440002', 1, 1, '2026-03-03', '10:00', '11:00', 'planned', NOW(), '550e8400-e29b-41d4-a716-446655440003')
ON CONFLICT DO NOTHING;

-- 4. TEST 1 : Disponibilité exacte (doit retourner 1 ligne)
SELECT 1 as test_disponibilite_exacte
FROM professor_availability pa
JOIN plannings p1 ON p1.id = '550e8400-e29b-41d4-a716-446655440002'
WHERE pa.professor_id = '550e8400-e29b-41d4-a716-446655440000'
  AND pa.day_date = p1.day_date
  AND pa.start_time <= p1.start_time
  AND pa.end_time >= p1.end_time
LIMIT 1;

-- 5. TEST 2 : Dépassement (doit retourner 0 ligne)
SELECT 1 as test_depassement
FROM professor_availability pa
JOIN plannings p1 ON p1.id = '550e8400-e29b-41d4-a716-446655440002'
WHERE pa.professor_id = '550e8400-e29b-41d4-a716-446655440000'
  AND pa.day_date = p1.day_date
  AND pa.start_time <= '11:00'  -- Simulation 11:00-13:00
  AND pa.end_time >= '13:00'
LIMIT 1;

-- 6. Nettoyage (optionnel)
-- DELETE FROM professor_availability WHERE professor_id = '550e8400-e29b-41d4-a716-446655440000';
-- DELETE FROM plannings WHERE id = '550e8400-e29b-41d4-a716-446655440002';
-- DELETE FROM professors WHERE id = '550e8400-e29b-41d4-a716-446655440000';
