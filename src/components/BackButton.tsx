/**
 * @file BackButton.tsx
 * @description Composant bouton de retour pour navigation arrière
 * 
 * Fonctionnalités :
 * - Navigation vers la page précédente dans l'historique
 * - Icône flèche gauche SVG
 * - Style cohérent avec le design system
 * - Effet hover
 * 
 * @module components/BackButton
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Composant BackButton - Bouton de retour vers la page précédente
 * 
 * Utilise l'historique du navigateur pour naviguer en arrière.
 * Équivalent à cliquer sur le bouton "Précédent" du navigateur.
 * 
 * @returns {JSX.Element} Bouton de retour stylisé
 * 
 * @example
 * <BackButton />
 */
export function BackButton() {
  // Hook de navigation React Router pour accéder à l'historique
  const navigate = useNavigate();

  // Rendu du bouton avec icône et texte
  return (
    <button
      onClick={() => navigate(-1)}  // Navigation arrière dans l'historique (-1 = page précédente)
      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
      type="button"  // Type button pour éviter la soumission de formulaire
    >
      {/* Icône flèche gauche SVG */}
      <svg 
        className="w-4 h-4"           // Taille de l'icône : 16x16px
        fill="none"                   // Pas de remplissage
        stroke="currentColor"         // Couleur du trait = couleur du texte
        viewBox="0 0 24 24"           // Zone de vue SVG
      >
        <path 
          strokeLinecap="round"       // Extrémités arrondies
          strokeLinejoin="round"      // Jointures arrondies
          strokeWidth={2}              // Épaisseur du trait
          d="M10 19l-7-7m0 0l7-7m-7 7h18"  // Chemin de la flèche gauche
        />
      </svg>
      Retour  {/* Texte du bouton */}
    </button>
  );
}
