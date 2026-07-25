import { pool } from './db.js';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runBigSeed() {
  console.log('[seed] Starting big seed...');
  const client = await pool.connect();
  try {
    const sql = await readFile(join(__dirname, '..', 'migrations', '004_big_seed.sql'), 'utf8');
    await client.query(sql);
    console.log('[seed] Big seed applied successfully.');
  } catch (err) {
    console.error('[seed] Error applying big seed:', err);
    throw err;
  } finally {
    client.release();
  }
}

runBigSeed()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
