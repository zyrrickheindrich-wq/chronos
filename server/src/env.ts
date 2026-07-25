/**
 * @file env.ts
 * @description Validation et chargement des variables d'environnement avec Zod
 * 
 * Ce fichier charge les variables d'environnement depuis le fichier .env
 * et les valide avec un schéma Zod strict. Si une variable est manquante
 * ou invalide, l'application s'arrête immédiatement avec un message d'erreur clair.
 * 
 * Variables d'environnement requises :
 * - PORT : Port d'écoute du serveur HTTP (par défaut 4000)
 * - CORS_ORIGIN : Origine autorisée pour CORS (par défaut http://localhost:3000)
 * - JWT_SECRET : Clé secrète pour signer les tokens JWT (minimum 16 caractères)
 * - JWT_EXPIRES_IN : Durée de validité des tokens JWT (par défaut 24h)
 * - DATABASE_URL : URL de connexion PostgreSQL (format: postgresql://user:password@host:port/database)
 * 
 * Sécurité :
 * - JWT_SECRET doit faire au moins 16 caractères
 * - DATABASE_URL est obligatoire et ne peut pas être vide
 * - Validation stricte avec Zod avant le démarrage de l'application
 * - Arrêt immédiat si une variable est invalide
 * 
 * @module env
 * @requires dotenv
 * @requires zod
 */

import dotenv from 'dotenv';
import { z } from 'zod';

/**
 * Chargement des variables d'environnement depuis le fichier .env
 * dotenv.config() lit le fichier .env à la racine du projet et charge
 * les variables dans process.env
 */
dotenv.config();

/**
 * Schéma de validation Zod pour les variables d'environnement
 * 
 * Définit les types, contraintes et valeurs par défaut pour chaque variable.
 * 
 * Champs :
 * - PORT : Numéro de port (converti en nombre, défaut 4000)
 * - CORS_ORIGIN : URL d'origine CORS (défaut http://localhost:3000)
 * - JWT_SECRET : Clé secrète JWT (minimum 16 caractères, OBLIGATOIRE)
 * - JWT_EXPIRES_IN : Durée de validité JWT (défaut 24h)
 * - DATABASE_URL : URL PostgreSQL (minimum 1 caractère, OBLIGATOIRE)
 * 
 * @type {z.ZodObject}
 */
const EnvSchema = z.object({
  PORT: z.coerce.number().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default('24h'),
  DATABASE_URL: z.string().min(1),
});

/**
 * Validation des variables d'environnement avec le schéma Zod
 * 
 * safeParse() valide les variables sans lever d'exception.
 * Le résultat contient soit les données validées (success: true)
 * soit les erreurs de validation (success: false).
 * 
 * @type {z.SafeParseReturnType}
 */
const parsed = EnvSchema.safeParse({
  PORT: process.env.PORT,
  CORS_ORIGIN: process.env.CORS_ORIGIN,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
  DATABASE_URL: process.env.DATABASE_URL,
});

/**
 * Vérification du résultat de la validation
 * 
 * Si la validation échoue :
 * - Affiche les erreurs de validation par champ
 * - Arrête le processus avec exit code 1
 * 
 * Cela empêche l'application de démarrer avec une configuration invalide,
 * ce qui pourrait causer des erreurs difficiles à déboguer plus tard.
 */
if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('[env] Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

/**
 * Export des variables d'environnement validées
 * 
 * Cet objet contient toutes les variables d'environnement validées
 * avec leurs types corrects (number pour PORT, string pour les autres).
 * 
 * Utilisation dans le code :
 * - env.PORT : number
 * - env.CORS_ORIGIN : string
 * - env.JWT_SECRET : string (minimum 16 caractères)
 * - env.JWT_EXPIRES_IN : string
 * - env.DATABASE_URL : string
 * 
 * @type {z.infer<typeof EnvSchema>}
 */
export const env = parsed.data;

