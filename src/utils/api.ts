/**
 * @file api.ts
 * @description Client HTTP configuré avec Axios pour les appels API
 * 
 * Ce module configure une instance Axios personnalisée avec :
 * - Authentification automatique via JWT
 * - Gestion centralisée des erreurs
 * - Interception des requêtes et réponses
 * - Redirection automatique en cas d'erreur 401
 * 
 * @module utils/api
 */

import axios from 'axios';
import { API_BASE_URL } from '../config';

const API_HTTP_BASE = `${API_BASE_URL}/api`;

/**
 * Fonction de débogage pour tracer les appels API
 * @param args - Arguments à logger (désactivé en production)
 */
function debugApi(...args: any[]) {
  void args;
}

/**
 * Variable globale pour éviter les boucles de logout
 * Utilisée pour prévenir les redirections infinies lors de la déconnexion
 */
let isLoggingOut = false;

/**
 * Définit l'état de déconnexion pour éviter les boucles infinies
 * @param value - true si l'utilisateur est en train de se déconnecter
 */
export function setLoggingOut(value: boolean) {
  isLoggingOut = value;
}

/**
 * Nettoyage complet des données de session côté client.
 *
 * Centralise ce qui était auparavant dupliqué entre l'intercepteur 401 ci-dessous et
 * AuthContext.tsx (logout() + vérification du token au montage), avec des périmètres
 * différents selon l'endroit (l'un oubliait sessionStorage, l'autre l'en-tête Axios).
 */
export function clearStoredAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user_info');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user_info');
  delete api.defaults.headers.common.Authorization;
}

/**
 * Instance Axios configurée pour les appels API
 * Inclut automatiquement le token JWT dans les headers
 */
const api = axios.create({
  baseURL: API_HTTP_BASE,
});

/**
 * Intercepteur de requêtes Axios
 * Ajoute automatiquement le token JWT à toutes les requêtes sortantes
 * 
 * @param config - Configuration de la requête Axios
 * @returns Configuration modifiée avec le header Authorization
 */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const hasAuthHeader = Boolean((config.headers as any)?.Authorization);
  const tokenLen = token ? token.length : 0;
  const method = (config.method || 'GET').toUpperCase();
  const url = config.url || '';
  debugApi('REQUEST', {
    baseURL: config.baseURL,
    url,
    method,
    hasAuthHeader,
    tokenLen,
    isLoggingOut,
  });

  return config;
});

/**
 * Intercepteurs de réponses Axios
 * Gère les réponses réussies et les erreurs de manière centralisée
 * 
 * Fonctionnalités :
 * - Logging des réponses réussies
 * - Gestion automatique des erreurs 401 (non autorisé)
 * - Redirection vers /login en cas d'authentification expirée
 * - Protection contre les boucles de redirection
 */
api.interceptors.response.use(
  (response) => {
    debugApi('RESPONSE', {
      baseURL: response.config?.baseURL,
      url: response.config?.url,
      method: (response.config?.method || 'GET').toUpperCase(),
      status: response.status,
      isLoggingOut,
    });
    return response;
  },
  (error) => {
    // Si on est en train de se déconnecter, ignorer les erreurs
    if (isLoggingOut) return Promise.reject(error);

    // Cas typique: CORS / réseau => pas de error.response
    const status = error?.response?.status;
    debugApi('ERROR', {
      baseURL: error?.config?.baseURL,
      url: error?.config?.url,
      method: (error?.config?.method || 'GET').toUpperCase(),
      status,
      message: error?.message,
      hasResponse: Boolean(error?.response),
      isLoggingOut,
    });
    
    if (error.response?.status === 401 && !isLoggingOut) {
      // Nettoyer la session et rediriger seulement si on n'est pas déjà sur login.
      // setLoggingOut(true) est posé AVANT le nettoyage pour que des requêtes
      // concurrentes qui échouent au même moment (ex: plusieurs appels en parallèle
      // sur le dashboard) ne redéclenchent pas chacune leur propre nettoyage/redirection.
      if (window.location.pathname !== '/login') {
        setLoggingOut(true);
        clearStoredAuth();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
