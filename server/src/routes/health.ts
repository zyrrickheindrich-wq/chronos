/**
 * @file health.ts
 * @description Route de vérification de l'état de santé de l'application
 * 
 * Cette route permet de vérifier que l'application et la base de données
 * sont opérationnelles. Elle est utilisée pour le monitoring et les health checks.
 * 
 * Endpoint :
 * - GET /api/health : Vérifie l'état de l'application et de la base de données
 * 
 * Réponses :
 * - 200 OK : { ok: true, db: true } - Application et DB fonctionnelles
 * - 500 Error : { ok: false, message: "..." } - Erreur de connexion à la DB
 * 
 * Utilisation :
 * - Monitoring de production (Kubernetes liveness/readiness probes)
 * - Tests d'intégration
 * - Vérification manuelle du statut de l'application
 * 
 * @module health
 * @requires express
 * @requires ../db
 */

import { Router } from 'express';
import { dbPing } from '../db.js';

/**
 * Router Express pour les routes de santé
 * @type {express.Router}
 */
export const healthRouter = Router();

/**
 * Route GET /api/health - Vérification de l'état de santé de l'application
 * 
 * Cette route vérifie que :
 * 1. L'application Express est opérationnelle (si la route répond)
 * 2. La base de données PostgreSQL est accessible (via dbPing)
 * 
 * Flux :
 * 1. Appel de dbPing() pour tester la connexion PostgreSQL
 * 2. Si succès : retourne { ok: true, db: true }
 * 3. Si échec : retourne { ok: false, message: "..." } avec status 500
 * 
 * Codes de retour :
 * - 200 OK : Application et base de données opérationnelles
 * - 500 Internal Server Error : Erreur de connexion à la base de données
 * 
 * Réponse succès :
 * ```json
 * {
 *   "ok": true,
 *   "db": true
 * }
 * ```
 * 
 * Réponse erreur :
 * ```json
 * {
 *   "ok": false,
 *   "message": "Connection refused"
 * }
 * ```
 * 
 * @route GET /api/health
 * @returns {Object} 200 - État de santé de l'application
 * @returns {Object} 500 - Erreur de connexion à la base de données
 */
healthRouter.get('/health', async (_req, res) => {
  try {
    const ok = await dbPing();
    return res.json({ ok: true, db: ok });
  } catch (e: any) {
    return res.status(500).json({ ok: false, message: e?.message || 'Erreur serveur' });
  }
});
