import 'express-async-errors';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './env.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { usersRouter } from './routes/users.js';
import { coursesRouter } from './routes/courses.js';
import { roomsRouter } from './routes/rooms.js';
import { professorsRouter } from './routes/professors.js';
import { assignmentsRouter } from './routes/assignments.js';
import { planningsRouter } from './routes/plannings.js';
// import { setupSwagger } from './swagger.js';

/**
 * Instance principale de l'application Express
 * @type {express.Application}
 */
const app = express();

/**
 * Headers de sécurité HTTP de base (X-Content-Type-Options, HSTS, X-Frame-Options, etc.).
 * Aucune protection de ce type n'existait auparavant. Cette API ne sert que du JSON
 * (pas de HTML), donc la CSP par défaut de helmet n'a aucun effet pratique ici.
 */
app.use(helmet());

/**
 * Configuration CORS pour autoriser les requêtes cross-origin
 * 
 * Origines autorisées :
 * - localhost:3000 : Frontend React en développement
 * - localhost:5173 : Frontend Vite en développement
 * - localhost:3001 : Frontend alternatif
 * - localhost:3003 : Frontend alternatif
 * 
 * Options de sécurité :
 * - credentials: true - Autorise l'envoi de cookies et headers d'authentification
 * - methods: Liste des méthodes HTTP autorisées
 * - allowedHeaders: Headers autorisés dans les requêtes
 * 
 * @type {cors.CorsOptions}
 */
const corsOptions: cors.CorsOptions = {
  origin: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    'http://localhost:3002',
    'http://127.0.0.1:3002',
    'http://localhost:3003',
    'http://127.0.0.1:3003',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

/**
 * Application du middleware CORS avec les options configurées
 * Permet les requêtes cross-origin depuis les origines autorisées
 */
app.use(cors(corsOptions));

/**
 * Gestion des requêtes OPTIONS pour le preflight CORS
 * Nécessaire pour les requêtes avec headers personnalisés (Authorization)
 */
app.options('*', cors(corsOptions));

/**
 * Middleware pour parser les requêtes JSON
 * Limite la taille du payload à 1MB pour éviter les attaques par saturation
 */
app.use(express.json({ limit: '1mb' }));

/**
 * Route de vérification de santé de l'application
 * GET /api/health - Retourne l'état de l'application et de la base de données
 */
app.use('/api', healthRouter);

/**
 * Routes d'authentification
 * POST /api/auth/login - Connexion utilisateur
 * GET /api/auth/me - Récupération du profil utilisateur connecté
 */
app.use('/api', authRouter);

/**
 * Routes de gestion des utilisateurs
 * Nécessite authentification et rôle 'admin'
 * GET /api/users - Liste des utilisateurs
 * POST /api/users - Création d'un utilisateur
 * PUT /api/users/:id - Modification d'un utilisateur
 * PATCH /api/users/:id/archive - Archivage d'un utilisateur
 * PATCH /api/users/:id/unarchive - Désarchivage d'un utilisateur
 */
app.use('/api/users', usersRouter);

/**
 * Routes de gestion des cours
 * Nécessite authentification et rôle 'ra'
 * GET /api/courses - Liste des cours
 * POST /api/courses - Création d'un cours
 * PUT /api/courses/:id - Modification d'un cours
 * PATCH /api/courses/:id/archive - Archivage d'un cours
 * PATCH /api/courses/:id/unarchive - Désarchivage d'un cours
 */
app.use('/api/courses', coursesRouter);

/**
 * Routes de gestion des salles
 * Nécessite authentification et rôle 'ra'
 * GET /api/rooms - Liste des salles
 * POST /api/rooms - Création d'une salle
 * PUT /api/rooms/:id - Modification d'une salle
 * PATCH /api/rooms/:id/archive - Archivage d'une salle
 * PATCH /api/rooms/:id/unarchive - Désarchivage d'une salle
 */
app.use('/api/rooms', roomsRouter);

/**
 * Routes de gestion des professeurs et disponibilités
 * Nécessite authentification et rôle 'ra'
 * GET /api/professors - Liste des professeurs
 * POST /api/professors - Création d'un professeur
 * PUT /api/professors/:id - Modification d'un professeur
 * PATCH /api/professors/:id/archive - Archivage d'un professeur
 * PATCH /api/professors/:id/unarchive - Désarchivage d'un professeur
 * GET /api/professors/:id/availability - Disponibilités d'un professeur
 * POST /api/professors/:id/availability - Ajout d'une disponibilité
 * DELETE /api/professors/:id/availability/:availabilityId - Suppression d'une disponibilité
 */
app.use('/api/professors', professorsRouter);

app.use('/api/assignments', assignmentsRouter);

app.use('/api/plannings', planningsRouter);

/**
 * Middleware d'erreur global — dernier filet de sécurité.
 *
 * `express-async-errors` (importé en tête de fichier) fait en sorte que toute
 * exception/rejet dans un handler async atterrisse ici via next(err), au lieu
 * de devenir un unhandledRejection global qui tuerait tout le process
 * (voir main.ts). Une erreur isolée sur UNE requête ne doit jamais faire
 * tomber le serveur entier.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[app] Unhandled route error:', err);
  if (res.headersSent) return;
  res.status(500).json({ message: 'Erreur serveur.' });
});

export default app;
