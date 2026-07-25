/**
 * Script pour vider toutes les tables de la base de données sauf users
 * ATTENTION: Cette opération supprime toutes les données (sauf users)
 */

import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Charger les variables d'environnement
dotenv.config({ path: join(__dirname, '../.env') });

const { Pool } = pg;

async function clearDatabase() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  const client = await pool.connect();

  try {
    console.log('🔄 Début du nettoyage de la base de données...\n');

    // Désactiver temporairement les contraintes de clés étrangères
    await client.query("SET session_replication_role = 'replica'");

    // Vider les tables dans l'ordre inverse des dépendances
    console.log('📋 Suppression des affectations...');
    await client.query('TRUNCATE TABLE assignments CASCADE');

    console.log('📅 Suppression des planifications...');
    await client.query('TRUNCATE TABLE plannings CASCADE');

    console.log('🕒 Suppression des disponibilités des professeurs...');
    await client.query('TRUNCATE TABLE professor_availability CASCADE');

    console.log('👨‍🏫 Suppression des professeurs...');
    await client.query('TRUNCATE TABLE professors CASCADE');

    console.log('🏫 Suppression des salles...');
    await client.query('TRUNCATE TABLE rooms CASCADE');

    console.log('📚 Suppression des cours...');
    await client.query('TRUNCATE TABLE courses CASCADE');

    // Réactiver les contraintes de clés étrangères
    await client.query("SET session_replication_role = 'origin'");

    // Réinitialiser les séquences pour que les IDs recommencent à 1
    console.log('\n🔢 Réinitialisation des séquences...');
    await client.query('ALTER SEQUENCE assignments_id_seq RESTART WITH 1');
    await client.query('ALTER SEQUENCE plannings_id_seq RESTART WITH 1');
    await client.query('ALTER SEQUENCE professor_availability_id_seq RESTART WITH 1');
    await client.query('ALTER SEQUENCE professors_id_seq RESTART WITH 1');
    await client.query('ALTER SEQUENCE rooms_id_seq RESTART WITH 1');
    await client.query('ALTER SEQUENCE courses_id_seq RESTART WITH 1');

    // Vérifier que les users sont toujours là
    const usersResult = await client.query('SELECT COUNT(*) FROM users');
    const userCount = parseInt(usersResult.rows[0].count);

    console.log('\n✅ Base de données nettoyée avec succès !');
    console.log(`👤 Utilisateurs préservés : ${userCount}`);
    console.log('\n📊 État des tables :');
    console.log('  - assignments: 0');
    console.log('  - plannings: 0');
    console.log('  - professor_availability: 0');
    console.log('  - professors: 0');
    console.log('  - rooms: 0');
    console.log('  - courses: 0');
    console.log(`  - users: ${userCount} ✓`);

  } catch (error) {
    console.error('\n❌ Erreur lors du nettoyage de la base de données:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Exécuter le script
clearDatabase()
  .then(() => {
    console.log('\n✨ Opération terminée avec succès !');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Échec de l\'opération:', error.message);
    process.exit(1);
  });
