/**
 * @file Input.tsx
 * @description Composant champ de saisie réutilisable avec label, icône et gestion d'erreurs
 * 
 * Fonctionnalités :
 * - Support de 4 types : text, email, password, number
 * - Label optionnel
 * - Icône optionnelle à gauche
 * - Affichage des erreurs de validation
 * - État désactivé
 * - Focus ring pour accessibilité
 * - Champ requis optionnel
 * 
 * @module components/Input
 */

import React from 'react';

/**
 * Props du composant Input
 * @interface InputProps
 */
interface InputProps {
  /** Identifiant HTML du champ (généré automatiquement si non fourni, utilisé pour lier le label via htmlFor) */
  id?: string;
  /** Label du champ (optionnel) */
  label?: string;
  /** Texte placeholder */
  placeholder?: string;
  /** Type de champ HTML (défaut: 'text') */
  type?: 'text' | 'email' | 'password' | 'number';
  /** Valeur du champ */
  value?: string | number;
  /** Message d'erreur à afficher */
  error?: string;
  /** État désactivé (défaut: false) */
  disabled?: boolean;
  /** Classes CSS additionnelles */
  className?: string;
  /** Icône à afficher à gauche du champ */
  icon?: React.ReactNode;
  /** Champ requis (défaut: false) */
  required?: boolean;
}

/**
 * Composant Input - Champ de saisie stylisé avec validation
 * 
 * @param {InputProps} props - Props du composant
 * @returns {JSX.Element} Élément input avec label et gestion d'erreurs
 * 
 * @example
 * <Input 
 *   label="Email" 
 *   type="email" 
 *   value={email} 
 *   error={emailError}
 *   required={true}
 * />
 */
export function Input({
  id,                           // Identifiant HTML (généré si absent)
  label,                       // Label du champ
  placeholder,                 // Texte placeholder
  type = 'text',              // Type de champ (défaut: text)
  value,                       // Valeur du champ
  error,                       // Message d'erreur
  disabled = false,            // État désactivé (défaut: false)
  className = '',              // Classes CSS additionnelles
  icon,                        // Icône optionnelle
  required = false             // Champ requis (défaut: false)
}: InputProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  // Classes de base pour le champ input
  // - block w-full : Affichage en bloc, largeur 100%
  // - px-3 py-2 : Padding horizontal et vertical
  // - border border-gray-300 : Bordure grise
  // - rounded-lg : Bordures arrondies
  // - shadow-sm : Ombre portée légère
  // - focus:ring-2 focus:ring-cite-green : Anneau de focus vert pour accessibilité
  const baseClasses = 'block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cite-green focus:ring-offset-2 focus:border-cite-green sm:text-sm';
  
  // Mapping des types vers leurs classes CSS
  // Tous les types utilisent la même couleur de texte (gris foncé)
  const typeClasses = {
    text: 'text-gray-900',        // Texte standard
    email: 'text-gray-900',       // Email
    password: 'text-gray-900',    // Mot de passe (masqué par le navigateur)
    number: 'text-gray-900',      // Nombre
  };
  
  // Combinaison de toutes les classes pour le champ input
  // Conditions :
  // - Si erreur : bordure rouge et focus ring rouge
  // - Si désactivé : fond gris et curseur not-allowed
  const inputClasses = `${baseClasses} ${typeClasses[type]} ${error ? 'border-red-300 focus:ring-red-500' : ''} ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`;
  
  // Classes pour le label
  // - block : Affichage en bloc
  // - text-sm font-medium : Texte petit et semi-gras
  // - text-gray-700 : Couleur grise foncée
  // - mb-2 : Marge inférieure de 8px
  const labelClasses = 'block text-sm font-medium text-gray-700 mb-2';
  
  // Classes pour le conteneur de l'icône
  // - absolute inset-y-0 left-0 : Positionnement absolu à gauche
  // - pl-3 : Padding gauche
  // - flex items-center : Centrage vertical de l'icône
  // - pointer-events-none : L'icône ne capture pas les événements de clic
  const iconClasses = 'absolute inset-y-0 left-0 pl-3 h-full flex items-center pointer-events-none';
  
  // Mapping des tailles d'icônes (non utilisé actuellement)
  // Prévu pour une future fonctionnalité de taille d'icône configurable
  const iconSizeClasses = {
    sm: 'h-4 w-4',    // Petite icône (16x16px)
    md: 'h-5 w-5',    // Icône moyenne (20x20px)
    lg: 'h-6 w-6',    // Grande icône (24x24px)
  };
  
  // Rendu du composant avec label, icône, input et message d'erreur
  return (
    <div className="relative">  {/* Conteneur principal */}
      {/* Affichage conditionnel du label */}
      {label && (
        <label className={labelClasses} htmlFor={inputId}>
          {label}  {/* Texte du label */}
        </label>
      )}
      <div className="relative">  {/* Conteneur pour input et icône */}
        {/* Affichage conditionnel de l'icône à gauche */}
        {icon && (
          <div className={iconClasses}>
            {icon}  {/* Icône SVG ou composant */}
          </div>
        )}
        {/* Champ input HTML avec toutes les props */}
        <input
          id={inputId}                   // Identifiant lié au label via htmlFor
          type={type}                    // Type HTML du champ
          value={value}                  // Valeur contrôlée
          placeholder={placeholder}      // Texte placeholder
          disabled={disabled}            // Attribut disabled
          className={inputClasses}       // Classes CSS combinées
          required={required}            // Attribut required pour validation HTML5
        />
        {/* Affichage conditionnel du message d'erreur */}
        {error && (
          <p className="mt-2 text-sm text-red-600">{error}</p>
        )}
      </div>
    </div>
  );
}
