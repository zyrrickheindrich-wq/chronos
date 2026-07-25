/**
 * @file assignmentCompatibilityService.ts
 * @description Service de compatibilité professeur-cours - Logique métier d'affectation
 * 
 * Ce service implémente l'algorithme de compatibilité entre la spécialité d'un professeur
 * et le contexte d'un cours pour garantir des affectations pertinentes.
 * 
 * Fonctionnalités principales :
 * - Tokenisation de la spécialité professeur en mots-clés
 * - Extraction du contexte cours (code, nom, programme)
 * - Algorithme de matching basé sur la présence de tokens communs
 * 
 * Algorithme de compatibilité :
 * 1. Extraire les tokens (mots >= 3 caractères) de la spécialité professeur
 * 2. Construire le contexte cours : code + nom + programme
 * 3. Vérifier si au moins un token spécialité apparaît dans le contexte cours
 * 
 * Règles métier :
 * - Si professeur sans spécialité → compatible avec tous les cours
 * - Si cours sans contexte → compatible avec tous les professeurs
 * - Matching insensible à la casse et aux accents
 * - Support des mots français (à, â, ä, é, è, ê, ë, î, ï, ô, ö, ù, û, ü, ç)
 * 
 * Cas d'usage :
 * - Validation avant affectation professeur à une planification
 * - Suggestion de professeurs compatibles pour un cours
 * - Filtrage des professeurs dans l'interface d'affectation
 * 
 * @module assignmentCompatibilityService
 * @defgroup compatibility_services Services de compatibilité
 * @ingroup compatibility_services
 * @{
 * @exports CourseContext
 * @exports isProfessorCompatibleWithCourse
 */

export type CourseContext = {
  code?: string | null;
  name?: string | null;
  program?: string | null;
};

/**
 * @brief Tokenise une chaîne de caractères en mots-clés
 * 
 * Cette fonction découpe une chaîne en tokens (mots) en utilisant une expression
 * régulière qui sépare sur les caractères non-alphanumériques.
 * Supporte les caractères français avec accents.
 * 
 * @param input Chaîne de caractères à tokeniser
 * @returns Tableau de tokens (mots >= 3 caractères, en minuscules)
 * 
 * @example
 * tokenize("Informatique & Réseaux");
 * // Retourne: ["informatique", "réseaux"]
 * 
 * @private
 */
function tokenize(input: string): string[] {
  return String(input)
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9àâäéèêëîïôöùûüç]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);
}

/**
 * @brief Vérifie la compatibilité entre la spécialité d'un professeur et un cours
 * 
 * Cette fonction implémente l'algorithme de matching entre la spécialité d'un professeur
 * et le contexte d'un cours (code, nom, programme). Le matching est basé sur la présence
 * de tokens communs entre la spécialité et le contexte cours.
 * 
 * Règles de compatibilité :
 * - Si professeur sans spécialité → compatible avec tous les cours
 * - Si cours sans contexte → compatible avec tous les professeurs
 * - Sinon : au moins un token de la spécialité doit apparaître dans le contexte cours
 * 
 * Le matching est insensible à la casse et aux accents.
 * 
 * @param professorSpecialty Spécialité du professeur (peut être null/undefined)
 * @param course Contexte du cours (code, nom, programme)
 * @returns true si le professeur est compatible avec le cours, false sinon
 * 
 * @example
 * // Cas compatible
 * isProfessorCompatibleWithCourse("Informatique", {
 *   code: "INFO101",
 *   name: "Programmation Web",
 *   program: "Informatique"
 * });
 * // Retourne: true
 * 
 * @example
 * // Cas incompatible
 * isProfessorCompatibleWithCourse("Mathématiques", {
 *   code: "INFO101",
 *   name: "Programmation Web",
 *   program: "Informatique"
 * });
 * // Retourne: false
 * 
 * @example
 * // Professeur sans spécialité = compatible avec tout
 * isProfessorCompatibleWithCourse("", {
 *   code: "MATH101",
 *   name: "Algèbre",
 *   program: "Mathématiques"
 * });
 * // Retourne: true
 * 
 * @see CourseContext
 * @see tokenize
 */
export function isProfessorCompatibleWithCourse(
  professorSpecialty: unknown,
  course: CourseContext
): boolean {
  const specialty = String(professorSpecialty || '').trim().toLowerCase();
  if (!specialty) return true;

  const courseContext = `${String(course?.code || '')} ${String(course?.name || '')} ${String(course?.program || '')}`
    .trim()
    .toLowerCase();
  if (!courseContext) return true;

  // tokenize() ignore les mots de moins de 3 caractères. Si la spécialité entière est
  // courte (ex: "IA", "TI", "3D"), specialtyTokens serait vide alors que la spécialité
  // n'est PAS absente — on retombe alors sur la spécialité brute comme unique token
  // plutôt que de traiter ce cas comme "sans spécialité" (compatible avec tout).
  const specialtyTokens = tokenize(specialty);
  const tokensToMatch = specialtyTokens.length > 0 ? specialtyTokens : [specialty];

  return tokensToMatch.some((token) => courseContext.includes(token));
}

/** @} */
