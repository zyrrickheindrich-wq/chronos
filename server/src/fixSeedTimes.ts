import { pool } from './db.js';

async function fixSeedTimes() {
  const client = await pool.connect();
  try {
    // Mettre à jour les disponibilités pour avoir des heures rondes (8h-12h, 13h-17h)
    const result = await client.query(`
      UPDATE professor_availability 
      SET start_time = CASE 
          WHEN EXTRACT(HOUR FROM start_time) < 12 THEN '08:00'::TIME
          ELSE '13:00'::TIME
        END,
        end_time = CASE 
          WHEN EXTRACT(HOUR FROM start_time) < 12 THEN '12:00'::TIME
          ELSE '17:00'::TIME
        END
      WHERE TRUE
    `);
    
    console.log(`Disponibilités mises à jour: ${result.rowCount} lignes`);
    
    // Mettre à jour les planifications pour avoir des heures rondes aussi
    const planResult = await client.query(`
      UPDATE plannings 
      SET start_time = CASE 
          WHEN EXTRACT(HOUR FROM start_time) < 12 THEN '08:00'::TIME
          ELSE '13:30'::TIME
        END,
        end_time = CASE 
          WHEN EXTRACT(HOUR FROM start_time) < 12 THEN '10:00'::TIME
          ELSE '15:30'::TIME
        END
      WHERE TRUE
    `);
    
    console.log(`Planifications mises à jour: ${planResult.rowCount} lignes`);
    
    // Vérifier les matches maintenant
    const match = await client.query(`
      SELECT 
        p.id as planning_id,
        p.day_date,
        p.start_time,
        p.end_time,
        c.name as course_name,
        r.name as room_name,
        prof.id as professor_id,
        prof.first_name,
        prof.last_name,
        pa.start_time as avail_start,
        pa.end_time as avail_end
      FROM plannings p
      JOIN courses c ON c.id = p.course_id
      JOIN rooms r ON r.id = p.room_id
      LEFT JOIN assignments a ON a.planning_id = p.id
      CROSS JOIN professors prof
      JOIN professor_availability pa ON pa.professor_id = prof.id
      WHERE a.id IS NULL
        AND p.status = 'PLANNED'
        AND prof.is_archived = false
        AND pa.day_date = p.day_date
        AND pa.start_time <= p.start_time
        AND pa.end_time >= p.end_time
      LIMIT 5
    `);
    
    console.log(`Matches après correction: ${(match.rowCount ?? 0)}`);
    if ((match.rowCount ?? 0) > 0) {
      console.table(match.rows);
    }
    
  } finally {
    client.release();
  }
}

fixSeedTimes().catch(console.error);
