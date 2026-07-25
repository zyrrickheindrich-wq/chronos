/**
 * @file main.ts
 * @description Serveur HTTP principal - Démarrage de l'application Express avec vérification de la base de données
 * 
 * Ce fichier est responsable du démarrage du serveur HTTP après avoir vérifié
 * que la connexion à la base de données PostgreSQL est fonctionnelle.
 * 
 * Flux de démarrage :
 * 1. Vérification de la connexion à la base de données (dbPing)
 * 2. Si succès : démarrage du serveur HTTP sur le port configuré
 * 3. Si échec : affichage de l'erreur et arrêt du processus
 * 
 * Gestion d'erreurs :
 * - Capture des exceptions non gérées (uncaughtException)
 * - Capture des promesses rejetées non gérées (unhandledRejection)
 * - Arrêt propre du processus en cas d'erreur critique
 * 
 * Configuration :
 * - Port d'écoute : défini dans env.PORT (par défaut 4000)
 * - Base de données : connexion via DATABASE_URL
 * 
 * @module main
 * @requires ./env
 * @requires ./db
 * @requires ./app
 */

import { env } from './env.js';
import { dbPing, formatDbError, pool } from './db.js';
import app from './app.js';

// Note : les handlers uncaughtException/unhandledRejection sont déjà enregistrés
// dans index.ts (exécuté avant l'import dynamique de ce fichier) — les ré-enregistrer
// ici les ferait déclencher deux fois pour la même erreur (double log, double exit).

/**
 * Fonction de démarrage du serveur HTTP
 * 
 * Cette fonction asynchrone effectue les étapes suivantes :
 * 1. Teste la connexion à la base de données PostgreSQL
 * 2. Si la connexion échoue : affiche l'erreur formatée et arrête le processus
 * 3. Si la connexion réussit : démarre le serveur HTTP Express
 * 4. Le serveur écoute sur le port configuré (env.PORT)
 * 
 * Vérifications effectuées :
 * - Connexion à PostgreSQL via dbPing()
 * - Formatage des erreurs de base de données pour faciliter le débogage
 * 
 * En cas de succès :
 * - Le serveur écoute sur http://localhost:{PORT}
 * - Affiche un message de confirmation dans la console
 * - L'application est prête à accepter des requêtes HTTP
 * 
 * En cas d'échec :
 * - Affiche l'erreur formatée avec formatDbError()
 * - Affiche l'erreur complète pour le débogage
 * - Arrête le processus avec exit code 1
 * 
 * @async
 * @function start
 * @returns {Promise<void>}
 * @throws {Error} Si la connexion à la base de données échoue
 */
async function start() {
  try {
    console.log('[server] Testing DB connection...');
    await dbPing();
    console.log('[server] DB connection OK!');
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('[server] DB connection failed:', formatDbError(err));
    console.error('[server] Full error:', err);
    process.exit(1);
  }

  const server = app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`[server] listening on http://localhost:${env.PORT}`);
    console.log('[server] Ready to accept requests');
  });

  // Arrêt propre : sans ça, un SIGTERM (déploiement, docker stop, PM2 restart) tue le
  // process brutalement, coupant les requêtes en cours et laissant des connexions
  // PostgreSQL non fermées proprement.
  const shutdown = (signal: string) => {
    // eslint-disable-next-line no-console
    console.log(`[server] ${signal} reçu, arrêt en cours...`);
    server.close(async () => {
      try {
        await pool.end();
      } finally {
        process.exit(0);
      }
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

/**
 * Appel de la fonction de démarrage
 * Démarre le serveur HTTP après vérification de la base de données
 */
start();
