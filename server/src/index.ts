/**
 * @file index.ts
 * @description Point d'entrée principal de l'application avec gestion globale des erreurs
 * 
 * Ce fichier est le premier à être exécuté au démarrage de l'application.
 * Il configure les gestionnaires d'erreurs globaux avant de charger le serveur principal.
 * 
 * Fonctionnalités :
 * - Capture des exceptions non gérées (uncaughtException)
 * - Capture des promesses rejetées non gérées (unhandledRejection)
 * - Chargement sécurisé du serveur principal avec gestion d'erreurs
 * - Affichage détaillé des erreurs pour faciliter le débogage
 * 
 * Flux de démarrage :
 * 1. Configuration des gestionnaires d'erreurs globaux
 * 2. Chargement dynamique de main.js (serveur HTTP)
 * 3. En cas d'erreur : affichage détaillé et arrêt propre du processus
 * 
 * Sécurité :
 * - Arrêt immédiat du processus en cas d'erreur critique (exit code 1)
 * - Logging complet des erreurs avec stack trace
 * - Gestion spéciale des erreurs de validation Zod/env
 * 
 * @module index
 * @requires ./main
 */

/**
 * Gestionnaire d'exceptions non capturées
 * 
 * Capture toutes les exceptions JavaScript qui ne sont pas gérées par un try/catch.
 * En cas d'exception non gérée, l'application affiche l'erreur complète et s'arrête
 * pour éviter un état instable.
 * 
 * Exemples d'exceptions capturées :
 * - Erreurs de syntaxe dans le code
 * - Erreurs de référence (variable non définie)
 * - Erreurs de type (appel de méthode sur undefined)
 * 
 * @param {Error} err - L'exception non capturée
 * @returns {void}
 */
process.on("uncaughtException", (err: any) => {
  console.error("[uncaughtException]", err);
  console.error("[uncaughtException stack]", err?.stack);
  process.exit(1);
});

/**
 * Gestionnaire de promesses rejetées non gérées
 * 
 * Capture toutes les promesses qui sont rejetées sans .catch() ou try/catch.
 * En cas de promesse rejetée non gérée, l'application affiche l'erreur et s'arrête
 * pour éviter un état instable.
 * 
 * Exemples de rejets capturés :
 * - Requêtes HTTP échouées sans gestion d'erreur
 * - Requêtes de base de données échouées sans .catch()
 * - Erreurs dans les fonctions async sans try/catch
 * 
 * @param {any} reason - La raison du rejet de la promesse
 * @returns {void}
 */
process.on("unhandledRejection", (reason: any) => {
  console.error("[unhandledRejection]", reason);
  console.error("[unhandledRejection stack]", (reason as any)?.stack);
  process.exit(1);
});

console.log("[boot] starting bootstrap...");

/**
 * Fonction de démarrage asynchrone de l'application
 * 
 * Cette IIFE (Immediately Invoked Function Expression) charge le serveur principal
 * de manière asynchrone avec une gestion d'erreurs complète.
 * 
 * Flux de démarrage :
 * 1. Import dynamique de main.js (permet de capturer les erreurs d'import)
 * 2. Si succès : le serveur HTTP démarre et écoute sur le port configuré
 * 3. Si échec : affichage détaillé de l'erreur et arrêt du processus
 * 
 * Gestion d'erreurs spéciale :
 * - Affichage de la stack trace complète
 * - Affichage des propriétés de l'objet d'erreur (utile pour Zod)
 * - Tentative de sérialisation JSON de l'erreur
 * - Exit code 1 pour indiquer une erreur au système d'exploitation
 * 
 * @async
 * @returns {Promise<void>}
 */
(async () => {
  try {
    // Charge le vrai serveur seulement ici (pour catcher les erreurs d'import/env)
    await import("./main.js");
  } catch (e: any) {
    console.error("[boot] failed to start:", e);
    console.error("[boot] stack:", e?.stack);
    // Si c'est un objet (erreur Zod/env), on force l'affichage des détails
    try { console.error("[boot] keys:", Object.getOwnPropertyNames(e ?? {})); } catch {}
    try { console.error("[boot] json:", JSON.stringify(e)); } catch {}
    process.exit(1);
  }
})();
