import { pool } from './db.js';

async function findMatch() {
  const client = await pool.connect();
  try {
    // Trouver une planification ET un prof disponible pour la même date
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
    
    console.log(`Matches trouvés: ${match.rowCount}`);
    console.table(match.rows);
    
    if (match.rowCount === 0) {
      // Pourquoi pas de match ? Afficher les dates de dispos vs dates de planifs
      const dates = await client.query(`
        SELECT 
          pa.day_date as avail_date,
          COUNT(*) as avail_count,
          (SELECT COUNT(*) FROM plannings p2 WHERE p2.day_date = pa.day_date AND p2.status = 'PLANNED') as planning_count
        FROM professor_availability pa
        GROUP BY pa.day_date
        ORDER BY pa.day_date
        LIMIT 10
      `);
      console.log('Disponibilités vs planifications par date:');
      console.table(dates.rows);
    }
    
  } finally {
    client.release();
  }
}

findMatch().catch(console.error);
