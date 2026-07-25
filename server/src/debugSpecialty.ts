import { pool } from './db.js';

async function debugSpecialty() {
  const client = await pool.connect();
  try {
    // Voir les spécialités exactes dans la DB
    const profs = await client.query('SELECT id, first_name, last_name, specialty FROM professors ORDER BY last_name, first_name');
    console.log('Professeurs et spécialités en DB:');
    console.table(profs.rows);
    
    // Voir les programmes exacts des cours
    const courses = await client.query('SELECT id, name, code, program FROM courses ORDER BY code');
    console.log('\nCours et programmes en DB:');
    console.table(courses.rows);
    
    // Voir un exemple de planification avec cours et profs
    const sample = await client.query(`
      SELECT p.id as planning_id, c.name as course_name, c.program, pr.first_name, pr.last_name, pr.specialty
      FROM plannings p
      JOIN courses c ON c.id = p.course_id
      LEFT JOIN assignments a ON a.planning_id = p.id
      LEFT JOIN professors pr ON pr.id = a.professor_id
      LIMIT 5
    `);
    console.log('\nExemples planifications:');
    console.table(sample.rows);
    
  } finally {
    client.release();
  }
}

debugSpecialty().catch(console.error);
