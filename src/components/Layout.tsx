/**
 * @file Layout.tsx
 * @description Composant de mise en page principal avec navigation et header
 * 
 * Fonctionnalités :
 * - Header fixe avec logo et menu utilisateur
 * - Sidebar responsive (desktop/mobile)
 * - Navigation adaptée au rôle (admin vs ra)
 * - Gestion de l'état ouvert/fermé de la sidebar
 * - Persistance de l'état dans localStorage
 * - Menu mobile avec overlay
 * - Déconnexion sécurisée
 * 
 * @module components/Layout
 */

import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * Props du composant Layout
 * @interface LayoutProps
 */
interface LayoutProps {
  /** Contenu de la page à afficher dans le layout */
  children: React.ReactNode;
}

/**
 * Composant Layout - Mise en page principale de l'application
 * 
 * Gère l'affichage du header, de la sidebar et du contenu principal.
 * Adapte la navigation selon le rôle de l'utilisateur.
 * 
 * @param {LayoutProps} props - Props du composant
 * @returns {JSX.Element} Layout complet avec navigation
 */
export function Layout({ children }: LayoutProps) {
  // Hooks d'authentification et de navigation
  const { state, logout, hasRole } = useAuth();  // État auth + fonctions
  const location = useLocation();                 // Route actuelle
  const navigate = useNavigate();                 // Navigation programmatique
  
  // États locaux pour la gestion de l'UI
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);        // Menu mobile ouvert/fermé
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);            // Menu utilisateur ouvert/fermé
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true); // Sidebar desktop ouverte/fermée

  // Effet : Restaurer l'état de la sidebar depuis localStorage au montage
  // Permet de conserver la préférence de l'utilisateur entre les sessions
  useEffect(() => {
    const raw = localStorage.getItem('ui.sidebarOpen');  // Récupérer la valeur stockée
    if (raw === '0') setIsDesktopSidebarOpen(false);     // '0' = fermée
    if (raw === '1') setIsDesktopSidebarOpen(true);      // '1' = ouverte
  }, []);  // Tableau de dépendances vide = exécution au montage uniquement

  /**
   * Bascule l'état ouvert/fermé de la sidebar desktop
   * Persiste l'état dans localStorage pour conservation entre sessions
   */
  const toggleSidebar = () => {
    setIsDesktopSidebarOpen((v) => {
      const next = !v;  // Inverser l'état actuel
      // Sauvegarder dans localStorage : '1' = ouvert, '0' = fermé
      localStorage.setItem('ui.sidebarOpen', next ? '1' : '0');
      return next;  // Retourner le nouvel état
    });
  };

  /**
   * Gère la déconnexion de l'utilisateur
   * Nettoie la session et redirige vers /login
   */
  const handleLogout = () => {
    logout();              // Appel de la fonction logout du contexte (nettoie token, etc.)
    navigate('/login');    // Redirection vers la page de connexion
  };

  const navItems = hasRole('admin')
    ? [
        {
          name: 'Dashboard',
          href: '/dashboard',
          icon: (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2 2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ),
        },
        {
          name: 'Utilisateurs',
          href: '/users',
          icon: (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a4 4 0 00-4-4h-1m-4 6H2v-2a4 4 0 014-4h1m6-4a4 4 0 10-8 0 4 4 0 008 0zm6 4a3 3 0 10-6 0 3 3 0 006 0z" />
            </svg>
          ),
        },
      ]
    : [
        {
          name: 'Tableau de bord',
          href: '/dashboard',
          icon: (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2 2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ),
        },
        {
          name: 'Calendrier',
          href: '/calendar',
          icon: (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          ),
        },
        {
          name: 'Planifications',
          href: '/plannings',
          icon: (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          ),
        },
        {
          name: 'Cours',
          href: '/courses',
          icon: (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          ),
        },
        {
          name: 'Salles',
          href: '/rooms',
          icon: (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          ),
        },
        {
          name: 'Professeurs',
          href: '/professors',
          icon: (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ),
        },
      ];

  const isActive = (href: string) => {
    return location.pathname === href || location.pathname.startsWith(href + '/');
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="header bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm" style={{ position: 'relative', zIndex: 10000 }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center">
              <button
                type="button"
                className="md:hidden mr-3 text-slate-600 hover:text-slate-900"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Ouvrir le menu"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <button
                type="button"
                className="hidden md:inline-flex mr-3 text-slate-600 hover:text-slate-900"
                onClick={toggleSidebar}
                aria-label="Afficher/masquer la navigation"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div className="flex-shrink-0">
                <Link to="/dashboard" className="flex items-center space-x-2">
                  <span className="text-xl font-bold text-slate-900">La Cité</span>
                  <span className="text-sm text-slate-500">Gestion des Horaires</span>
                </Link>
              </div>
            </div>

            {/* User menu */}
            <div className="flex items-center space-x-3">
              <div className="hidden md:flex flex-col items-end">
                <div className="text-sm font-medium text-slate-900 leading-tight">
                  {state.user?.firstName} {state.user?.lastName}
                </div>
                <div className="text-xs text-slate-500">
                  {state.user?.email}
                </div>
              </div>

              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen((v) => !v)}
                  className="flex items-center text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                >
                  <span className="sr-only">Ouvrir le menu utilisateur</span>
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center shadow-md ring-1 ring-white/10">
                    <span className="text-white font-medium text-sm">
                      {state.user?.firstName?.[0]?.toUpperCase() || state.user?.email?.[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white/90 backdrop-blur-md border border-slate-200 rounded-xl shadow-xl overflow-hidden" style={{ zIndex: 9999 }}>
                    <div className="px-4 py-3 border-b border-slate-200">
                      <div className="text-sm font-medium text-slate-900">
                        {state.user?.firstName} {state.user?.lastName}
                      </div>
                      <div className="text-xs text-slate-500 truncate">{state.user?.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        handleLogout();
                      }}
                      className="block w-full text-left px-4 py-3 text-sm text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                    >
                      Se déconnecter
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile sidebar */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-slate-900/95 backdrop-blur-md shadow-2xl p-4 overflow-y-auto border-r border-slate-800">
            <div className="flex items-center justify-between mb-6">
              <div className="text-sm font-semibold text-white">Menu</div>
              <button
                type="button"
                className="text-slate-400 hover:text-white transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Fermer"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <nav className="space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`group flex items-center text-sm font-medium rounded-xl transition-all duration-200 ${
                    isActive(item.href)
                      ? 'bg-orange-500/20 text-orange-400 shadow-md'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.icon}
                  <span className="ml-3">{item.name}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main content */}
      <div>
        {/* Sidebar desktop (overlay) */}
        <aside
          className="sidebar hidden md:flex fixed left-0 bottom-0 w-64 overflow-y-auto bg-slate-900/95 backdrop-blur-md border-r border-slate-800 shadow-2xl"
          style={{
            top: '4rem',
            transform: isDesktopSidebarOpen ? 'translateX(0)' : 'translateX(-110%)',
            transition: 'transform 200ms ease',
            zIndex: 40,
          }}
        >
          <div className="flex flex-col h-full w-full pt-5 pb-4">
            <nav className="mt-2 flex-1 px-3 space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`group flex items-center px-3 py-2 text-sm font-medium rounded-xl transition-all duration-200 ${
                    isActive(item.href)
                      ? 'bg-orange-500/20 text-orange-400 shadow-md'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="ml-3">{item.name}</span>
                </Link>
              ))}
            </nav>
          </div>
        </aside>

        {isDesktopSidebarOpen && (
          <button
            type="button"
            className="hidden md:flex items-center justify-center"
            onClick={toggleSidebar}
            aria-label="Fermer la navigation"
            style={{
              position: 'fixed',
              left: 8,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 36,
              height: 44,
              borderRadius: 12,
              background: 'rgba(255, 255, 255, 0.92)',
              border: '1px solid rgba(214, 222, 234, 0.95)',
              boxShadow: '0 8px 22px rgba(11, 18, 32, 0.10)',
              zIndex: 45,
            }}
          >
            <svg className="h-5 w-5 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}

        {!isDesktopSidebarOpen && (
          <button
            type="button"
            className="hidden md:flex items-center justify-center"
            onClick={toggleSidebar}
            aria-label="Ouvrir la navigation"
            style={{
              position: 'fixed',
              left: 8,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 36,
              height: 44,
              borderRadius: 12,
              background: 'rgba(255, 255, 255, 0.92)',
              border: '1px solid rgba(214, 222, 234, 0.95)',
              boxShadow: '0 8px 22px rgba(11, 18, 32, 0.10)',
              zIndex: 45,
            }}
          >
            <svg className="h-5 w-5 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}

        {/* Main content area (shifts when sidebar is open) */}
        <main
          style={{
            marginLeft: isDesktopSidebarOpen ? '16rem' : '0',
            transition: 'margin-left 200ms ease',
          }}
        >
          <div className="py-6">
            <div className="content-shell">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
