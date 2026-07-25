/**
 * @file Card.tsx
 * @description Composant carte réutilisable pour afficher du contenu dans un conteneur stylisé
 * 
 * Fonctionnalités :
 * - Fond blanc avec bordures arrondies
 * - Ombre portée pour effet de profondeur
 * - Effet hover optionnel (élévation + translation)
 * - Classes CSS personnalisables
 * 
 * @module components/Card
 */

import React from 'react';

/**
 * Props du composant Card
 * @interface CardProps
 */
interface CardProps {
  /** Contenu de la carte */
  children: React.ReactNode;
  /** Classes CSS additionnelles */
  className?: string;
  /** Active l'effet hover (défaut: true) */
  hover?: boolean;
}

/**
 * Composant Card - Conteneur stylisé pour afficher du contenu
 * 
 * @param {CardProps} props - Props du composant
 * @returns {JSX.Element} Élément div stylisé en carte
 * 
 * @example
 * <Card hover={true}>
 *   <h2>Titre</h2>
 *   <p>Contenu de la carte</p>
 * </Card>
 */
export function Card({ children, className = '', hover = true }: CardProps) {
  // Classes de base pour le style de carte
  // - bg-white : Fond blanc
  // - rounded-lg : Bordures arrondies (8px)
  // - shadow-md : Ombre portée moyenne pour effet de profondeur
  // - border border-gray-200 : Bordure grise légère
  const baseClasses = 'bg-white rounded-lg shadow-md border border-gray-200';
  
  // Classes pour l'effet hover (si activé)
  // - shadow-lg : Ombre portée plus prononcée au survol
  // - transform -translate-y-1 : Translation verticale de -4px pour effet d'élévation
  const hoverClasses = hover ? 'shadow-lg transform -translate-y-1' : '';
  
  // Rendu de la carte avec toutes les classes combinées
  return (
    <div className={`${baseClasses} ${hoverClasses} ${className}`}>
      {children}  {/* Contenu de la carte */}
    </div>
  );
}
