import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pool } from './db.js';
import bcrypt from 'bcryptjs';

const SAFE_MIGRATIONS = new Set([
  '001_init.sql',
  '003_add_created_by_column.sql',
  '005_professors_specialty_not_null.sql',
  '006_professors_email_unique.sql',
]);

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(
      `create table if not exists schema_migrations (
         filename text primary key,
         applied_at timestamptz not null default now()
       )`
    );

    const migrationsDir = join(process.cwd(), 'migrations');
    const sqlFiles = (await readdir(migrationsDir)).filter((name) => name.toLowerCase().endsWith('.sql'));

    // Avertir explicitement si un fichier .sql existe mais n'est pas listé dans
    // SAFE_MIGRATIONS : auparavant il était filtré en silence et jamais appliqué,
    // ce qui pouvait laisser une migration oubliée sans qu'on s'en aperçoive avant
    // un bug en prod.
    const ignored = sqlFiles.filter((name) => !SAFE_MIGRATIONS.has(name));
    if (ignored.length > 0) {
      // eslint-disable-next-line no-console
      console.warn(`[migrate] ATTENTION : fichiers .sql ignorés (absents de SAFE_MIGRATIONS) : ${ignored.join(', ')}`);
    }

    const files = sqlFiles
      .filter((name) => SAFE_MIGRATIONS.has(name))
      .sort((a, b) => a.localeCompare(b));

    for (const filename of files) {
      const alreadyApplied = await client.query(
        'select 1 from schema_migrations where filename = $1 limit 1',
        [filename]
      );

      if ((alreadyApplied.rowCount ?? 0) > 0) {
        continue;
      }

      const file = join(migrationsDir, filename);
      const sql = await readFile(file, 'utf8');

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('insert into schema_migrations (filename) values ($1)', [filename]);
        await client.query('COMMIT');
        // eslint-disable-next-line no-console
        console.log(`[migrate] applied ${filename}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }

    const passwordHash = await bcrypt.hash('password', 12);
    const seeded = await client.query('update users set password_hash = $1 where password_hash = $2 returning email', [passwordHash, 'TEMP']);
    if ((seeded.rowCount ?? 0) > 0) {
      const emails = seeded.rows.map((r: any) => r.email).join(', ');
      // eslint-disable-next-line no-console
      console.warn(
        `[migrate] ATTENTION : mot de passe par défaut "password" appliqué aux comptes seed (${emails}). ` +
        `Changez-le immédiatement si cette base n'est pas un environnement local/CI jetable.`
      );
    }
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
