/**
 * Script pour remplir la base de données avec des données de test
 * 15 enregistrements par table
 */

import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env') });

const { Pool } = pg;

async function seedDatabase() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  const client = await pool.connect();

  try {
    console.log('🌱 Début du remplissage de la base de données...\n');

    // 1. Insérer 15 cours
    console.log('📚 Insertion de 15 cours...');
    const courses = [
      { code: 'MATH101', name: 'Mathématiques I', duration: 180, program: 'Sciences', level: 'Automne', type: 'classe' },
      { code: 'INFO201', name: 'Programmation Java', duration: 180, program: 'Informatique', level: 'Hiver', type: 'labo' },
      { code: 'PHYS101', name: 'Physique générale', duration: 120, program: 'Sciences', level: 'Automne', type: 'classe' },
      { code: 'CHEM101', name: 'Chimie organique', duration: 150, program: 'Sciences', level: 'Printemps', type: 'labo' },
      { code: 'INFO301', name: 'Base de données', duration: 180, program: 'Informatique', level: 'Hiver', type: 'labo' },
      { code: 'MATH201', name: 'Algèbre linéaire', duration: 120, program: 'Sciences', level: 'Hiver', type: 'classe' },
      { code: 'INFO101', name: 'Introduction informatique', duration: 180, program: 'Informatique', level: 'Automne', type: 'labo' },
      { code: 'STAT201', name: 'Statistiques avancées', duration: 120, program: 'Mathématiques', level: 'Printemps', type: 'classe' },
      { code: 'WEB301', name: 'Développement Web', duration: 180, program: 'Informatique', level: 'Été', type: 'labo' },
      { code: 'ALGO201', name: 'Algorithmes et structures', duration: 150, program: 'Informatique', level: 'Hiver', type: 'classe' },
      { code: 'RESO301', name: 'Réseaux informatiques', duration: 180, program: 'Informatique', level: 'Printemps', type: 'labo' },
      { code: 'SECU401', name: 'Cybersécurité', duration: 120, program: 'Informatique', level: 'Automne', type: 'labo' },
      { code: 'IA401', name: 'Intelligence Artificielle', duration: 180, program: 'Informatique', level: 'Hiver', type: 'labo' },
      { code: 'CALC301', name: 'Calcul différentiel', duration: 120, program: 'Mathématiques', level: 'Automne', type: 'classe' },
      { code: 'PROJ501', name: 'Projet de synthèse', duration: 180, program: 'Informatique', level: 'Printemps', type: 'labo' },
    ];

    for (const course of courses) {
      await client.query(
        'INSERT INTO courses (code, name, duration_minutes, program, study_level, required_room_type) VALUES ($1, $2, $3, $4, $5, $6)',
        [course.code, course.name, course.duration, course.program, course.level, course.type]
      );
    }
    console.log('✅ 15 cours insérés');

    // 2. Insérer 15 salles
    console.log('\n🏫 Insertion de 15 salles...');
    const rooms = [
      { name: 'A-101', type: 'classe', capacity: 30 },
      { name: 'A-102', type: 'classe', capacity: 35 },
      { name: 'A-103', type: 'classe', capacity: 40 },
      { name: 'B-201', type: 'labo', capacity: 25 },
      { name: 'B-202', type: 'labo', capacity: 20 },
      { name: 'B-203', type: 'labo', capacity: 30 },
      { name: 'C-301', type: 'classe', capacity: 50 },
      { name: 'C-302', type: 'classe', capacity: 45 },
      { name: 'D-101', type: 'labo', capacity: 15 },
      { name: 'D-102', type: 'labo', capacity: 20 },
      { name: 'E-201', type: 'classe', capacity: 60 },
      { name: 'E-202', type: 'classe', capacity: 55 },
      { name: 'F-301', type: 'labo', capacity: 25 },
      { name: 'F-302', type: 'labo', capacity: 30 },
      { name: 'G-401', type: 'classe', capacity: 40 },
    ];

    for (const room of rooms) {
      await client.query(
        'INSERT INTO rooms (name, type, capacity) VALUES ($1, $2, $3)',
        [room.name, room.type, room.capacity]
      );
    }
    console.log('✅ 15 salles insérées');

    // 3. Insérer 15 professeurs
    console.log('\n👨‍🏫 Insertion de 15 professeurs...');
    const professors = [
      { firstName: 'Marie', lastName: 'Dubois', email: 'marie.dubois@collegecite.ca', specialty: 'Mathématiques, Algèbre, Calcul' },
      { firstName: 'Jean', lastName: 'Martin', email: 'jean.martin@collegecite.ca', specialty: 'Informatique, Java, Programmation' },
      { firstName: 'Sophie', lastName: 'Bernard', email: 'sophie.bernard@collegecite.ca', specialty: 'Physique, Sciences' },
      { firstName: 'Pierre', lastName: 'Petit', email: 'pierre.petit@collegecite.ca', specialty: 'Chimie, Sciences, Laboratoire' },
      { firstName: 'Claire', lastName: 'Durand', email: 'claire.durand@collegecite.ca', specialty: 'Base de données, SQL, PostgreSQL' },
      { firstName: 'Luc', lastName: 'Moreau', email: 'luc.moreau@collegecite.ca', specialty: 'Mathématiques, Statistiques, Probabilités' },
      { firstName: 'Anne', lastName: 'Simon', email: 'anne.simon@collegecite.ca', specialty: 'Informatique, Python, Programmation' },
      { firstName: 'Marc', lastName: 'Laurent', email: 'marc.laurent@collegecite.ca', specialty: 'Statistiques, Analyse de données' },
      { firstName: 'Julie', lastName: 'Lefebvre', email: 'julie.lefebvre@collegecite.ca', specialty: 'Web, HTML, CSS, JavaScript, React' },
      { firstName: 'Thomas', lastName: 'Roux', email: 'thomas.roux@collegecite.ca', specialty: 'Algorithmes, Structures de données' },
      { firstName: 'Emma', lastName: 'Girard', email: 'emma.girard@collegecite.ca', specialty: 'Réseaux, TCP/IP, Cisco' },
      { firstName: 'Nicolas', lastName: 'Bonnet', email: 'nicolas.bonnet@collegecite.ca', specialty: 'Sécurité, Cryptographie, Cybersécurité' },
      { firstName: 'Laura', lastName: 'Fournier', email: 'laura.fournier@collegecite.ca', specialty: 'IA, Machine Learning, Python' },
      { firstName: 'David', lastName: 'Mercier', email: 'david.mercier@collegecite.ca', specialty: 'Calcul, Mathématiques avancées' },
      { firstName: 'Camille', lastName: 'Blanc', email: 'camille.blanc@collegecite.ca', specialty: 'Gestion de projet, Informatique' },
    ];

    const profIds = [];
    for (const prof of professors) {
      const result = await client.query(
        'INSERT INTO professors (first_name, last_name, email, specialty) VALUES ($1, $2, $3, $4) RETURNING id',
        [prof.firstName, prof.lastName, prof.email, prof.specialty]
      );
      profIds.push(result.rows[0].id);
    }
    console.log('✅ 15 professeurs insérés');

    // 4. Ajouter des disponibilités pour chaque professeur
    console.log('\n🕒 Insertion des disponibilités des professeurs...');
    let availabilityCount = 0;
    for (const profId of profIds) {
      // Ajouter 3 disponibilités par professeur (lundi, mercredi, vendredi)
      const dates = [
        '2026-04-20', // Lundi
        '2026-04-22', // Mercredi
        '2026-04-24', // Vendredi
      ];
      
      for (const date of dates) {
        await client.query(
          'INSERT INTO professor_availability (professor_id, day_date, start_time, end_time) VALUES ($1, $2, $3, $4)',
          [profId, date, '08:00', '17:00']
        );
        availabilityCount++;
      }
    }
    console.log(`✅ ${availabilityCount} disponibilités insérées`);

    // 5. Insérer 15 planifications
    console.log('\n📅 Insertion de 15 planifications...');
    const plannings = [
      { courseId: 1, roomId: 1, date: '2026-04-20', start: '08:00', end: '11:00' },
      { courseId: 2, roomId: 4, date: '2026-04-20', start: '13:00', end: '16:00' },
      { courseId: 3, roomId: 2, date: '2026-04-21', start: '09:00', end: '11:00' },
      { courseId: 4, roomId: 5, date: '2026-04-21', start: '14:00', end: '16:30' },
      { courseId: 5, roomId: 6, date: '2026-04-22', start: '08:00', end: '11:00' },
      { courseId: 6, roomId: 3, date: '2026-04-22', start: '13:00', end: '15:00' },
      { courseId: 7, roomId: 9, date: '2026-04-23', start: '08:00', end: '11:00' },
      { courseId: 8, roomId: 7, date: '2026-04-23', start: '13:00', end: '15:00' },
      { courseId: 9, roomId: 10, date: '2026-04-24', start: '08:00', end: '11:00' },
      { courseId: 10, roomId: 8, date: '2026-04-24', start: '13:00', end: '15:30' },
      { courseId: 11, roomId: 13, date: '2026-04-25', start: '09:00', end: '12:00' },
      { courseId: 12, roomId: 14, date: '2026-04-25', start: '14:00', end: '16:00' },
      { courseId: 13, roomId: 4, date: '2026-04-28', start: '08:00', end: '11:00' },
      { courseId: 14, roomId: 11, date: '2026-04-28', start: '13:00', end: '15:00' },
      { courseId: 15, roomId: 6, date: '2026-04-29', start: '08:00', end: '11:00' },
    ];

    const planningIds = [];
    for (const planning of plannings) {
      const result = await client.query(
        'INSERT INTO plannings (course_id, room_id, day_date, start_time, end_time, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
        [planning.courseId, planning.roomId, planning.date, planning.start, planning.end, 'PLANNED']
      );
      planningIds.push(result.rows[0].id);
    }
    console.log('✅ 15 planifications insérées');

    // 6. Insérer des affectations (un professeur par planification)
    console.log('\n📋 Insertion des affectations...');
    for (let i = 0; i < planningIds.length; i++) {
      const profId = profIds[i % profIds.length]; // Rotation des professeurs
      await client.query(
        'INSERT INTO assignments (planning_id, professor_id) VALUES ($1, $2)',
        [planningIds[i], profId]
      );
    }
    console.log('✅ 15 affectations insérées');

    // Afficher le résumé
    console.log('\n📊 Résumé du remplissage :');
    const coursesCount = await client.query('SELECT COUNT(*) FROM courses');
    const roomsCount = await client.query('SELECT COUNT(*) FROM rooms');
    const profsCount = await client.query('SELECT COUNT(*) FROM professors');
    const availCount = await client.query('SELECT COUNT(*) FROM professor_availability');
    const planCount = await client.query('SELECT COUNT(*) FROM plannings');
    const assignCount = await client.query('SELECT COUNT(*) FROM assignments');

    console.log(`  - Cours: ${coursesCount.rows[0].count}`);
    console.log(`  - Salles: ${roomsCount.rows[0].count}`);
    console.log(`  - Professeurs: ${profsCount.rows[0].count}`);
    console.log(`  - Disponibilités: ${availCount.rows[0].count}`);
    console.log(`  - Planifications: ${planCount.rows[0].count}`);
    console.log(`  - Affectations: ${assignCount.rows[0].count}`);

  } catch (error) {
    console.error('\n❌ Erreur lors du remplissage:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedDatabase()
  .then(() => {
    console.log('\n✨ Base de données remplie avec succès !');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Échec du remplissage:', error.message);
    process.exit(1);
  });
