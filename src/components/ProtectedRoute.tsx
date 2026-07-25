/**
 * @file ProtectedRoute.tsx
 * @description Composant de protection de routes avec authentification et autorisation RBAC
 * 
 * Fonctionnalités :
 * - Vérification de l'authentification JWT
 * - Vérification des rôles utilisateur (RBAC)
 * - Redirection automatique vers /login si non authentifié
 * - Affichage d'un spinner pendant le chargement
 * - Affichage d'un message d'erreur si accès refusé
 * - Support de rôles multiples (tableau)
 * 
 * @module components/ProtectedRoute
 */

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * Props du composant ProtectedRoute
 * @interface ProtectedRouteProps
 */
interface ProtectedRouteProps {
  /** Composants enfants à protéger */
  children: React.ReactNode;
  /** Rôle(s) requis pour accéder à la route (optionnel) */
  requiredRole?: 'admin' | 'ra' | ('admin' | 'ra')[];
}

/**
 * Composant ProtectedRoute - Protège une route avec authentification et autorisation
 * 
 * Flux de vérification :
 * 1. Vérifier si l'authentification est en cours de chargement
 * 2. Vérifier si l'utilisateur est authentifié
 * 3. Vérifier si l'utilisateur a le rôle requis (si spécifié)
 * 4. Afficher le contenu si toutes les vérifications passent
 * 
 * @param {ProtectedRouteProps} props - Props du composant
 * @returns {JSX.Element} Contenu protégé, spinner, redirection ou message d'erreur
 * 
 * @example
 * <ProtectedRoute requiredRole="admin">
 *   <AdminPanel />
 * </ProtectedRoute>
 */
export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  // Récupération de l'état d'authentification et de la fonction hasRole
  const { state, hasRole } = useAuth();

  // ÉTAPE 1 : Vérification du chargement de l'authentification
  // Affiche un spinner pendant que le token JWT est validé
  if (state.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        {/* Spinner animé avec rotation infinie */}
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-cite-green"></div>
      </div>
    );
  }

  // ÉTAPE 2 : Vérification de l'authentification
  // Si l'utilisateur n'est pas authentifié, rediriger vers /login
  // replace=true : Remplace l'entrée dans l'historique (empêche le retour arrière)
  if (!state.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // ÉTAPE 3 : Vérification du rôle requis (RBAC - Role-Based Access Control)
  if (requiredRole) {
    // CAS 1 : Tableau de rôles (l'utilisateur doit avoir AU MOINS UN des rôles)
    if (Array.isArray(requiredRole)) {
      // Vérifier si l'utilisateur possède au moins un des rôles requis
      const hasRequiredRole = requiredRole.some(role => hasRole(role));
      // Si aucun rôle ne correspond, afficher un message d'accès refusé
      if (!hasRequiredRole) {
        return (
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-red-600 mb-4">Accès refusé</h1>
              <p className="text-gray-600">Vous n'avez pas les permissions nécessaires pour accéder à cette page.</p>
            </div>
          </div>
        );
      }
    } 
    // CAS 2 : Rôle unique (l'utilisateur doit avoir exactement ce rôle)
    else if (!hasRole(requiredRole)) {
      // Si le rôle ne correspond pas, afficher un message d'accès refusé
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Accès refusé</h1>
            <p className="text-gray-600">Vous n'avez pas les permissions nécessaires pour accéder à cette page.</p>
          </div>
        </div>
      );
    }
  }

  // ÉTAPE 4 : Toutes les vérifications sont passées, afficher le contenu protégé
  return <>{children}</>;
}
