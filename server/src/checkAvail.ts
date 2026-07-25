import { pool } from './db.js';

async function checkAvail() {
  const client = await pool.connect();
  try {
    const r = await client.query('SELECT COUNT(*) as total FROM professor_availability');
    console.log('Total availabilities:', r.rows[0].total);
    
    // Exemple de disponibilités
    const sample = await client.query('SELECT * FROM professor_availability LIMIT 5');
    console.log('Sample availabilities:', sample.rows);
  } finally {
    client.release();
  }
}

checkAvail().catch(console.error);
