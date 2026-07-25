/**
 * @file Button.tsx
 * @description Composant bouton réutilisable avec variantes de style et tailles
 * 
 * Fonctionnalités :
 * - 3 variantes : primary (vert), secondary (gris), danger (rouge)
 * - 3 tailles : sm, md, lg
 * - Support état désactivé
 * - Support type button/submit pour formulaires
 * - Classes CSS personnalisables
 * - Focus ring pour accessibilité
 * 
 * @module components/Button
 */

import React from 'react';

/**
 * Props du composant Button
 * @interface ButtonProps
 */
interface ButtonProps {
  /** Contenu du bouton (texte, icônes, etc.) */
  children: React.ReactNode;
  /** Variante de style du bouton (défaut: 'primary') */
  variant?: 'primary' | 'secondary' | 'danger';
  /** Taille du bouton (défaut: 'md') */
  size?: 'sm' | 'md' | 'lg';
  /** État désactivé du bouton (défaut: false) */
  disabled?: boolean;
  /** Fonction appelée au clic */
  onClick?: () => void;
  /** Type HTML du bouton (défaut: 'button') */
  type?: 'button' | 'submit';
  /** Classes CSS additionnelles */
  className?: string;
}

/**
 * Composant Button - Bouton réutilisable avec styles prédéfinis
 * 
 * @param {ButtonProps} props - Props du composant
 * @returns {JSX.Element} Élément bouton stylisé
 * 
 * @example
 * <Button variant="primary" size="md" onClick={handleClick}>
 *   Enregistrer
 * </Button>
 */
export function Button({ 
  children,                    // Contenu du bouton
  variant = 'primary',         // Variante de style (défaut: primary)
  size = 'md',                 // Taille (défaut: md)
  disabled = false,            // État désactivé (défaut: false)
  onClick,                     // Gestionnaire de clic
  type = 'button',             // Type HTML (défaut: button)
  className = ''               // Classes CSS additionnelles
}: ButtonProps) {
  // Classes de base communes à tous les boutons
  // - inline-flex : Affichage flex inline pour alignement du contenu
  // - items-center justify-center : Centrage du contenu
  // - rounded-lg : Bordures arrondies
  // - transition-colors : Animation douce des changements de couleur
  // - focus:ring-2 : Anneau de focus pour accessibilité (WCAG)
  const baseClasses = 'inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-cite-green focus:ring-offset-2';
  
  // Mapping des variantes vers leurs classes CSS respectives
  // Chaque variante définit : couleur de fond, couleur au survol, couleur du texte
  const variantClasses = {
    primary: 'bg-cite-green hover:bg-green-700 text-white',        // Vert CITE (action principale)
    secondary: 'bg-gray-100 hover:bg-gray-200 text-gray-700',      // Gris (action secondaire)
    danger: 'bg-red-600 hover:bg-red-700 text-white',              // Rouge (action destructive)
  };
  
  // Mapping des tailles vers leurs classes CSS respectives
  // Chaque taille définit : padding horizontal, padding vertical, taille du texte
  const sizeClasses = {
    sm: 'px-3 py-2 text-xs',      // Petit : padding réduit, texte xs
    md: 'px-4 py-2 text-sm',      // Moyen : padding standard, texte sm
    lg: 'px-6 py-3 text-base',    // Grand : padding augmenté, texte base
  };
  
  // Combinaison de toutes les classes CSS
  // Ordre : base → variante → taille → classes personnalisées
  const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;
  
  // Classes pour l'état désactivé
  // - opacity-50 : Réduit l'opacité à 50% pour indiquer visuellement l'état désactivé
  // - cursor-not-allowed : Change le curseur pour indiquer que l'action n'est pas disponible
  const disabledClasses = disabled ? 'opacity-50 cursor-not-allowed' : '';
  
  // Rendu du bouton HTML avec toutes les props et classes combinées
  return (
    <button
      type={type}                                    // Type HTML (button ou submit)
      className={`${classes} ${disabledClasses}`}    // Toutes les classes CSS combinées
      onClick={onClick}                              // Gestionnaire de clic
      disabled={disabled}                            // Attribut HTML disabled
    >
      {children}                                     {/* Contenu du bouton */}
    </button>
  );
}
