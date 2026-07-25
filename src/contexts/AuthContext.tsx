/**
 * @file AuthContext.tsx
 * @description Contexte React pour la gestion de l'authentification
 * 
 * Ce module fournit un contexte global pour gérer l'état d'authentification
 * de l'application. Il utilise le pattern Context + Reducer pour un état
 * prévisible et centralisé.
 * 
 * Fonctionnalités :
 * - Authentification JWT avec localStorage
 * - Validation automatique du token au chargement
 * - Gestion du cycle de vie de la session
 * - Vérification des rôles utilisateur
 * 
 * @module contexts/AuthContext
 */

import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { User, LoginCredentials, AuthState } from '../types';
import api, { setLoggingOut, clearStoredAuth } from '../utils/api';

/**
 * Type du contexte d'authentification
 * Définit les méthodes et l'état disponibles via le contexte
 * @interface AuthContextType
 */
interface AuthContextType {
  state: AuthState;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  hasRole: (role: 'admin' | 'ra') => boolean;
}

/**
 * Contexte React pour l'authentification
 * Utiliser via le hook useAuth()
 */
const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Actions possibles pour le reducer d'authentification
 * @typedef AuthAction
 */
type AuthAction =
  | { type: 'LOGIN_START' }
  | { type: 'LOGIN_SUCCESS'; payload: { user: User; token: string } }
  | { type: 'LOGIN_FAILURE' }
  | { type: 'LOGOUT' }
  | { type: 'SET_LOADING'; payload: boolean };

/**
 * État initial de l'authentification
 * Récupère le token depuis localStorage si disponible
 */
const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: false,
  isLoading: true,
};

/**
 * Reducer pour gérer l'état d'authentification
 * 
 * @param state - État actuel
 * @param action - Action à appliquer
 * @returns Nouvel état après application de l'action
 */
function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'LOGIN_START':
      return { ...state, isLoading: true };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        isLoading: false,
      };
    case 'LOGIN_FAILURE':
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
}

/**
 * Provider du contexte d'authentification
 * Doit envelopper l'application entière pour fournir l'état d'auth
 * 
 * @param children - Composants enfants
 * @returns Provider React avec état d'authentification
 * @example
 * <AuthProvider>
 *   <App />
 * </AuthProvider>
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    // S'assurer qu'on n'est pas en mode "logout" au chargement de l'app
    setLoggingOut(false);
    const token = localStorage.getItem('token');
    if (token) {
      // Valider le token et récupérer l'utilisateur
      api.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          const data = res.data as { id: number; email: string; role: string; createdAt: string };
          const user: User = {
            id: String(data.id),
            email: data.email,
            role: data.role === 'admin' ? 'admin' : 'ra',
            createdAt: data.createdAt,
          };
          dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
        })
        .catch(() => {
          clearStoredAuth();
          dispatch({ type: 'SET_LOADING', payload: false });
        });
    } else {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  /**
   * Authentifie un utilisateur avec email et mot de passe
   * 
   * @param credentials - Email et mot de passe
   * @throws Error si les identifiants sont invalides
   * @example
   * await login({ email: 'user@example.com', password: 'password123' })
   */
  const login = async (credentials: LoginCredentials) => {
    // Réactiver les interceptions normales après un logout
    setLoggingOut(false);
    dispatch({ type: 'LOGIN_START' });
    try {
      const res = await api.post('/auth/login', credentials);
      const data = res.data as { token: string; user: { id: number; email: string; role: string } };
      const user: User = {
        id: String(data.user.id),
        email: data.user.email,
        role: data.user.role === 'admin' ? 'admin' : 'ra',
        createdAt: '',
      };
      const token = data.token;
      localStorage.setItem('token', token);
      dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
    } catch (error) {
      dispatch({ type: 'LOGIN_FAILURE' });
      throw error;
    }
  };

  /**
   * Déconnecte l'utilisateur et nettoie la session
   * Redirige automatiquement vers /login
   */
  const logout = () => {
    // Activer le garde-fou pour éviter les boucles
    setLoggingOut(true);

    // Nettoyage de session centralisé (voir utils/api.ts)
    clearStoredAuth();

    // Dispatch du logout
    dispatch({ type: 'LOGOUT' });

    // Forcer la redirection vers login
    window.location.href = '/login';
  };

  /**
   * Vérifie si l'utilisateur connecté possède un rôle spécifique
   * 
   * @param role - Rôle à vérifier ('admin' ou 'ra')
   * @returns true si l'utilisateur a le rôle demandé
   * @example
   * if (hasRole('admin')) {
   *   // Afficher le panneau admin
   * }
   */
  const hasRole = (role: 'admin' | 'ra'): boolean => {
    return state.user?.role === role;
  };

  return (
    <AuthContext.Provider value={{ state, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook personnalisé pour accéder au contexte d'authentification
 * 
 * @returns Contexte d'authentification avec état et méthodes
 * @throws Error si utilisé en dehors d'un AuthProvider
 * @example
 * const { state, login, logout, hasRole } = useAuth();
 * if (state.isAuthenticated) {
 *   // Utilisateur connecté
 * }
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
