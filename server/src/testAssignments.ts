import { pool } from './db.js';

async function testAssignments() {
  const client = await pool.connect();
  try {
    // 1. Vérifier les planifications sans affectation
    const unassigned = await client.query(`
      SELECT p.id, p.day_date, p.start_time, p.end_time, c.name as course_name, c.program, r.name as room_name
      FROM plannings p
      JOIN courses c ON c.id = p.course_id
      JOIN rooms r ON r.id = p.room_id
      LEFT JOIN assignments a ON a.planning_id = p.id
      WHERE a.id IS NULL
      AND p.status = 'PLANNED'
      ORDER BY p.day_date, p.start_time
      LIMIT 5
    `);
    
    console.log('Planifications sans affectation:');
    console.table(unassigned.rows);
    
    if (unassigned.rowCount === 0) {
      console.log('Toutes les planifications ont déjà un professeur assigné');
      return;
    }
    
    // 2. Prendre la première planification non assignée
    const planning = unassigned.rows[0];
    console.log('\nTest avec la planification:', planning);
    
    // 3. Trouver un professeur disponible pour cette date/plage
    const availableProf = await client.query(`
      SELECT pr.id, pr.first_name, pr.last_name, pr.specialty
      FROM professors pr
      WHERE pr.is_archived = false
      AND EXISTS (
        SELECT 1 FROM professor_availability pa
        WHERE pa.professor_id = pr.id
        AND pa.day_date = $1
        AND pa.start_time <= $2
        AND pa.end_time >= $3
      )
      AND NOT EXISTS (
        SELECT 1 FROM assignments a2
        JOIN plannings p2 ON p2.id = a2.planning_id
        WHERE a2.professor_id = pr.id
        AND p2.day_date = $1
        AND p2.status <> 'CANCELLED'
        AND (p2.start_time < $3 AND p2.end_time > $2)
      )
      ORDER BY 
        CASE 
          WHEN $4 ILIKE '%droit%' AND pr.specialty ILIKE '%droit%' THEN 1
          WHEN $4 ILIKE '%informatique%' AND pr.specialty ILIKE ANY (ARRAY['%programmation%', '%base%', '%réseau%', '%développement%', '%algorithm%']) THEN 1
          WHEN $4 ILIKE '%gestion%' AND pr.specialty ILIKE ANY (ARRAY['%gestion%', '%comptabilité%', '%marketing%', '%analyse%']) THEN 1
          ELSE 2
        END
      LIMIT 3
    `, [planning.day_date, planning.start_time, planning.end_time, planning.program]);
    
    console.log('\nProfesseurs disponibles:');
    console.table(availableProf.rows);
    
    if (availableProf.rowCount === 0) {
      console.log('Aucun professeur disponible pour ce créneau');
      return;
    }
    
    // 4. Tester l'affectation avec le premier prof disponible
    const professor = availableProf.rows[0];
    console.log('\nTest affectation avec:', professor);
    
    // Vérifier la compatibilité spécialité/programme
    const prog = planning.program.toLowerCase();
    const spec = professor.specialty.toLowerCase();
    
    let compatible = false;
    if (prog.includes('informatique') || prog.includes('techniques')) {
      compatible = spec.includes('programmation') || spec.includes('base') || spec.includes('réseau') || spec.includes('développement') || spec.includes('algorithm');
    } else if (prog.includes('gestion')) {
      compatible = spec.includes('gestion') || spec.includes('comptabilité') || spec.includes('marketing') || spec.includes('analyse');
    } else if (prog.includes('droit')) {
      compatible = spec.includes('droit');
    }
    
    console.log(`\nCompatibilité spécialité/programme: ${compatible}`);
    console.log(`Programme: "${prog}" vs Spécialité: "${spec}"`);
    
    if (!compatible) {
      console.log('Le professeur n\'est pas compatible avec le programme du cours');
    }
    
  } finally {
    client.release();
  }
}

testAssignments().catch(console.error);
