import { pool } from './db.js';

async function debugAssign() {
  const client = await pool.connect();
  try {
    // Trouver une planification sans affectation
    const planning = await client.query(`
      SELECT p.id, p.day_date, p.start_time, p.end_time, c.name as course_name, r.name as room_name
      FROM plannings p
      JOIN courses c ON c.id = p.course_id
      JOIN rooms r ON r.id = p.room_id
      LEFT JOIN assignments a ON a.planning_id = p.id
      WHERE a.id IS NULL
      AND p.status = 'PLANNED'
      LIMIT 1
    `);
    
    if (planning.rowCount === 0) {
      console.log('Aucune planification sans affectation trouvée');
      return;
    }
    
    const p = planning.rows[0];
    console.log('Planification testée:', p);
    
    // Prendre un prof au hasard
    const prof = await client.query('SELECT id, first_name, last_name FROM professors LIMIT 1');
    if (prof.rowCount === 0) {
      console.log('Aucun prof trouvé');
      return;
    }
    
    const professor = prof.rows[0];
    console.log('Prof testé:', professor);
    
    // Vérifier sa disponibilité pour cette date/plage
    const avail = await client.query(`
      SELECT 1
      FROM professor_availability pa
      WHERE pa.professor_id = $1
        AND pa.day_date = $2
        AND pa.start_time <= $3
        AND pa.end_time >= $4
      LIMIT 1
    `, [professor.id, p.day_date, p.start_time, p.end_time]);
    
    console.log('Disponible?', (avail.rowCount ?? 0) > 0);
    
    // Afficher toutes les dispos de ce prof pour cette date
    const allAvail = await client.query(`
      SELECT start_time, end_time
      FROM professor_availability pa
      WHERE pa.professor_id = $1
        AND pa.day_date = $2
    `, [professor.id, p.day_date]);
    
    console.log('Toutes les dispos du prof ce jour:', allAvail.rows);
    
  } finally {
    client.release();
  }
}

debugAssign().catch(console.error);
