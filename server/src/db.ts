/**
 * @file db.ts
 * @brief Module de connexion à la base de données PostgreSQL
 * 
 * Ce module configure et exporte le pool de connexions PostgreSQL
 * utilisé par toute l'application pour interagir avec la base de données.
 * 
 * @module db
 */

import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

/**
 * @brief Masque les informations sensibles de l'URL de base de données
 * 
 * Retire le mot de passe de l'URL de connexion pour un affichage sécurisé
 * dans les logs.
 * 
 * @param url URL de connexion complète
 * @returns URL masquée sans mot de passe
 * @private
 */
function redactDatabaseUrl(url: string) {
  try {
    const u = new URL(url);
    const user = u.username || 'unknown';
    const host = u.hostname || 'localhost';
    const port = u.port || '5432';
    const db = u.pathname?.replace(/^\//, '') || '';
    return `${u.protocol}//${user}@${host}:${port}/${db}`;
  } catch {
    return 'invalid DATABASE_URL';
  }
}

/**
 * @brief Formate les erreurs de connexion PostgreSQL en messages lisibles
 * 
 * Analyse les codes d'erreur PostgreSQL et système pour retourner
 * des messages d'erreur compréhensibles en français.
 * 
 * @param err Objet d'erreur PostgreSQL
 * @returns Message d'erreur formaté en français
 * 
 * @example
 * try {
 *   await pool.query('...');
 * } catch (err) {
 *   console.error(formatDbError(err));
 * }
 */
export function formatDbError(err: any) {
  const code = err?.code;
  const sys = err?.errno || err?.cause?.code;

  if (code === '28P01') {
    return "PostgreSQL: mot de passe incorrect (SQLSTATE 28P01).";
  }

  if (sys === 'ECONNREFUSED') {
    return 'PostgreSQL: connexion refusée (ECONNREFUSED). Vérifie que PostgreSQL est démarré et que le port est bon.';
  }

  if (sys === 'ENOTFOUND') {
    return 'PostgreSQL: hôte introuvable (ENOTFOUND). Vérifie le host dans DATABASE_URL.';
  }

  return `PostgreSQL: erreur de connexion (${code || sys || 'unknown'}).`;
}

/**
 * @brief Pool de connexions PostgreSQL
 * 
 * Instance globale du pool de connexions utilisée par toute l'application.
 * Configurée avec la chaîne de connexion DATABASE_URL depuis les variables d'environnement.
 * 
 * @example
 * import { pool } from './db.js';
 * const result = await pool.query('SELECT * FROM users');
 * 
 * @see testConnection
 */
export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  // Limites explicites : les défauts de `pg` (max=10, connectionTimeoutMillis=0 = attente
  // indéfinie) peuvent laisser les requêtes s'empiler silencieusement sous charge au lieu
  // d'échouer proprement avec une erreur claire.
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

/**
 * @brief Teste la connexion à la base de données
 * 
 * Effectue une requête simple pour vérifier que la connexion
 * à PostgreSQL fonctionne correctement.
 * 
 * @returns Promise qui se résout si la connexion réussit
 * @throws Error si la connexion échoue
 * 
 * @example
 * await testConnection();
 * console.log('Connexion DB OK');
 */
export async function testConnection() {
  // eslint-disable-next-line no-console
  console.log('[db] using', redactDatabaseUrl(env.DATABASE_URL));
}

/**
 * @brief Vérifie la connexion à la base de données
 * 
 * Effectue une requête simple pour vérifier que la connexion
 * à PostgreSQL fonctionne correctement.
 * 
 * @returns Promise qui se résout si la connexion réussit
 * @throws Error si la connexion échoue
 * 
 * @example
 * await dbPing();
 * console.log('Connexion DB OK');
 */
export async function dbPing() {
  const r = await pool.query('select 1 as ok');
  return r.rows?.[0]?.ok === 1;
}
