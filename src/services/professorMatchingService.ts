import { Professor, Course } from '../types';

type DomainKey = keyof typeof DOMAIN_TOKENS;

export interface FilteringConfig {
  enableScoring: boolean;
  minScoreThreshold: number;
  maxResults: number;
  enableFuzzyMatching: boolean;
  customRules: Array<{
    name: string;
    triggers: string[];
    tokens: string[];
    weight: number;
  }>;
}

export const DEFAULT_CONFIG: FilteringConfig = {
  enableScoring: true,
  minScoreThreshold: 20,
  maxResults: 10,
  enableFuzzyMatching: true,
  customRules: [],
};

export const DOMAIN_TOKENS = {
  math: {
    triggers: ['math', 'mathématique', 'calcul', 'algèbre', 'géométrie', 'statistique'],
    tokens: ['math', 'mathématique', 'calcul', 'stat'],
  },
  physics: {
    triggers: ['phys', 'physique', 'mécanique', 'optique', 'électricité'],
    tokens: ['phys', 'physique', 'mécanique'],
  },
  computer_science: {
    triggers: ['info', 'informatique', 'algorithm', 'algo', 'programm', 'prog', 'code'],
    tokens: ['informatique', 'algo', 'programmation', 'code'],
  },
  database: {
    triggers: ['base de données', 'bdd', 'database', 'db', 'sql', 'donnée'],
    tokens: ['base de données', 'bdd', 'sql', 'db'],
  },
  network: {
    triggers: ['réseau', 'reseau', 'net', 'tcp', 'ip', 'wifi'],
    tokens: ['réseau', 'reseau', 'network', 'net'],
  },
  chemistry: {
    triggers: ['chimie', 'molécule', 'réaction', 'lab'],
    tokens: ['chimie', 'moléculaire'],
  },
  biology: {
    triggers: ['bio', 'biologie', 'cellule', 'génétique'],
    tokens: ['biologie', 'bio', 'génétique'],
  },
  engineering: {
    triggers: ['ingénieur', 'engineer', 'génie', 'industrial'],
    tokens: ['ingénierie', 'génie', 'industrial'],
  },
  business: {
    triggers: ['gestion', 'management', 'business', 'admin', 'comptabilité'],
    tokens: ['gestion', 'management', 'business', 'admin'],
  },
  languages: {
    triggers: ['français', 'anglais', 'espagnol', 'langue', 'linguistique'],
    tokens: ['français', 'anglais', 'espagnol', 'langue'],
  },
} as const;

export const TOKEN_VARIATIONS = {
  math: ['math', 'maths', 'mathématique', 'mathematique', 'calcul'],
  prog: ['prog', 'programm', 'programmation', 'code', 'coding'],
  réseau: ['réseau', 'reseau', 'network', 'net'],
  db: ['db', 'bdd', 'database'],
  algo: ['algo', 'algorithm', 'algorithme'],
} as const;

const STOP_WORDS = new Set([
  'de',
  'des',
  'du',
  'la',
  'le',
  'les',
  'et',
  'en',
  'a',
  'à',
  'au',
  'aux',
  'd',
  'l',
]);

// Canonicalization for common multi-word concepts and synonyms.
// Keep tokens accent-insensitive (normalizeText will handle).
const PHRASE_SYNONYMS: Array<{ phrase: string; canonical: string }> = [
  { phrase: 'base de donnees', canonical: 'database' },
  { phrase: 'base donnees', canonical: 'database' },
  { phrase: 'bdd', canonical: 'database' },
  { phrase: 'database', canonical: 'database' },
  { phrase: 'systemes embarques', canonical: 'embedded' },
  { phrase: 'intelligence artificielle', canonical: 'ai' },
  { phrase: 'machine learning', canonical: 'ai' },
  { phrase: 'apprentissage automatique', canonical: 'ai' },
  { phrase: 'reseaux informatiques', canonical: 'network' },
  { phrase: 'reseau', canonical: 'network' },
  { phrase: 'programmation', canonical: 'programming' },
  { phrase: 'dev', canonical: 'programming' },
  { phrase: 'developpement', canonical: 'programming' },
  { phrase: 'algorithmique', canonical: 'algorithms' },
  { phrase: 'algorithme', canonical: 'algorithms' },
  { phrase: 'mathematiques', canonical: 'math' },
  { phrase: 'physique', canonical: 'physics' },
  { phrase: 'chimie', canonical: 'chemistry' },
  { phrase: 'biologie', canonical: 'biology' },
];

function stemFrLight(token: string): string {
  // very light stemming: strip common plural/feminine endings.
  // token is expected normalized already.
  let t = token;
  if (t.length <= 4) return t;
  t = t.replace(/(ements|ement)$/g, '');
  t = t.replace(/(ations|ation)$/g, '');
  t = t.replace(/(iques|ique)$/g, '');
  t = t.replace(/(euses|euse|eurs|eur)$/g, '');
  t = t.replace(/(ennes|enne)$/g, '');
  t = t.replace(/(istes|iste)$/g, '');
  t = t.replace(/(ances|ance)$/g, '');
  t = t.replace(/(ences|ence)$/g, '');
  t = t.replace(/(es|s)$/g, '');
  return t;
}

function normalizeText(input: string): string {
  return String(input)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenize(input: string): string[] {
  const norm = normalizeText(input);
  if (!norm) return [];
  const base = norm
    .split(' ')
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => !STOP_WORDS.has(t));

  const stemmed = base.map((t) => stemFrLight(t));

  // Add bigrams (two-word tokens) to better catch phrases without explicit dictionary entry.
  const bigrams: string[] = [];
  for (let i = 0; i < stemmed.length - 1; i += 1) {
    bigrams.push(`${stemmed[i]}_${stemmed[i + 1]}`);
  }

  // Apply phrase synonyms on the full normalized string.
  const canonicals: string[] = [];
  for (const p of PHRASE_SYNONYMS) {
    const phrase = normalizeText(p.phrase);
    if (phrase && norm.includes(phrase)) canonicals.push(normalizeText(p.canonical));
  }

  return Array.from(new Set([...stemmed, ...bigrams, ...canonicals]));
}

export interface CourseContext {
  level: 'basic' | 'intermediate' | 'advanced';
  type: 'theory' | 'practice' | 'lab';
  domains: Array<keyof typeof DOMAIN_TOKENS>;
  keyText: string;
  rawText: string;
}

export interface ProfessorMatch {
  professor: Professor;
  score: number;
  matchedTokens: string[];
  matchedDomains: Array<keyof typeof DOMAIN_TOKENS>;
  professorDomains: Array<keyof typeof DOMAIN_TOKENS>;
  courseContext: CourseContext;
}

export class ProfessorMatchingService {
  constructor(private config: FilteringConfig = DEFAULT_CONFIG) {}

  findCompatibleProfessors(course: Course, allProfessors: Professor[]): ProfessorMatch[] {
    const context = this.extractCourseContext(course);
    const wantedTokens = this.extractWantedTokens(context);
    const wantedDomains = new Set(context.domains);

    // Le backend ne bloque jamais une affectation sur la base de la compatibilité
    // spécialité/cours (c'est une suggestion à la discrétion du RA — voir
    // assignmentCompatibilityService.ts et le commentaire dans routes/assignments.ts).
    // Le frontend ne doit donc jamais EXCLURE un professeur de la liste : filtrer par
    // minScoreThreshold/maxResults pouvait vider complètement la liste si aucune
    // spécialité ne correspondait aux domaines codés en dur ci-dessus, empêchant toute
    // affectation via ce modal. On se contente de trier les meilleurs matchs en premier.
    const matches = allProfessors
      .filter(p => !p.isArchived)
      .map(prof => this.scoreProfessor(prof, wantedTokens, wantedDomains, context))
      .sort((a, b) => b.score - a.score);

    return matches;
  }

  extractCourseContext(course: Course): CourseContext {
    const keyText = normalizeText(`${course.code} ${course.name}`);
    const rawText = normalizeText(`${course.code} ${course.name} ${course.program} ${course.studyLevel}`);
    
    const level = rawText.includes('intro') || rawText.includes('initiation') ? 'basic' :
                  rawText.includes('advanced') || rawText.includes('avance') ? 'advanced' : 'intermediate';
    
    const type = rawText.includes('lab') || rawText.includes('laboratoire') ? 'lab' :
                 rawText.includes('tp') || rawText.includes('pratique') ? 'practice' : 'theory';
    
    const keyDomains = Object.entries(DOMAIN_TOKENS)
      .filter(([_, config]) => config.triggers.some((t) => keyText.includes(normalizeText(t))))
      .map(([domain]) => domain as DomainKey);

    // Prefer domains detected from code+name (more specific) over program/studyLevel (broader)
    const domains = (keyDomains.length > 0 ? keyDomains : Object.entries(DOMAIN_TOKENS)
      .filter(([_, config]) => config.triggers.some((t) => rawText.includes(normalizeText(t))))
      .map(([domain]) => domain as DomainKey));
    
    return { level, type, domains, keyText, rawText };
  }

  private extractWantedTokens(context: CourseContext): Set<string> {
    const tokens = new Set<string>();
    for (const domain of context.domains) {
      const domainTokens = DOMAIN_TOKENS[domain]?.tokens || [];
      domainTokens.forEach((t: string) => tokens.add(normalizeText(t)));
    }

    for (const rule of this.config.customRules) {
      const triggers = rule.triggers.map((t) => normalizeText(t));
      if (triggers.some((tr) => context.rawText.includes(tr))) {
        rule.tokens.forEach((t) => tokens.add(normalizeText(t)));
      }
    }

    // Add only the most discriminating tokens (course code + name), not program/studyLevel
    tokenize(context.keyText).forEach((t) => tokens.add(t));
    return tokens;
  }

  private detectProfessorDomains(prof: Professor): DomainKey[] {
    const spec = normalizeText(prof.specialty || '');
    if (!spec) return [];
    const specTokens = tokenize(spec);
    const domains: DomainKey[] = [];
    for (const [k, cfg] of Object.entries(DOMAIN_TOKENS) as Array<[DomainKey, (typeof DOMAIN_TOKENS)[DomainKey]]>) {
      const triggers = [...cfg.triggers, ...cfg.tokens].map((t) => normalizeText(t));
      const triggerTokens = triggers.flatMap((t) => tokenize(t));
      if (triggers.some((t) => spec.includes(t)) || triggerTokens.some((tt) => specTokens.includes(tt))) {
        domains.push(k);
      }
    }
    return domains;
  }

  private scoreProfessor(
    prof: Professor, 
    wantedTokens: Set<string>, 
    wantedDomains: Set<string>,
    courseContext: CourseContext
  ): ProfessorMatch {
    const specRaw = prof.specialty || '';
    const spec = normalizeText(specRaw);
    const specTokens = tokenize(specRaw);
    const professorDomains = this.detectProfessorDomains(prof);
    const professorDomainsSet = new Set(professorDomains);
    const courseDomainsSet = new Set(courseContext.domains as DomainKey[]);
    const intersectionDomains = Array.from(courseDomainsSet).filter((d) => professorDomainsSet.has(d));
    
    // Tokens exacts
    const matchedTokens = Array.from(wantedTokens).filter((t: string) => 
      this.config.enableFuzzyMatching ? 
      this.tokenMatches(t, spec) : 
      spec.includes(t)
    );
    
    // Domaines
    const matchedDomains: Array<keyof typeof DOMAIN_TOKENS> = [];
    wantedDomains.forEach((d: string) => {
      if (d in DOMAIN_TOKENS) {
        const domain = d as DomainKey;
        if (professorDomainsSet.has(domain)) matchedDomains.push(domain);
      }
    });

    const courseTokens = tokenize(courseContext.keyText);
    const tokenOverlap = courseTokens.filter((t) => specTokens.includes(t));

    // Calcul du score (plus robuste)
    // - Si on détecte des domaines côté cours: il faut favoriser la correspondance de domaines
    // - Sinon: on base surtout sur l'overlap token
    const domainIntersectionScore = intersectionDomains.length * 30;
    const domainScore = matchedDomains.length * 18;
    const tokenScore = matchedTokens.length * 10;
    const overlapScore = tokenOverlap.length * 4;

    const hasCourseDomains = (courseContext.domains?.length ?? 0) > 0;
    const hasProfessorDomains = professorDomains.length > 0;
    const domainConfidenceBonus = hasCourseDomains && hasProfessorDomains && intersectionDomains.length > 0 ? 10 : 0;

    const score = Math.min(100, domainIntersectionScore + domainScore + tokenScore + overlapScore + domainConfidenceBonus);
    
    return {
      professor: prof,
      score,
      matchedTokens,
      matchedDomains,
      professorDomains,
      courseContext,
    };
  }

  private tokenMatches(token: string, text: string): boolean {
    const tok = normalizeText(token);
    if (!tok) return false;
    if (text.includes(tok)) return true;

    // Also try stemmed token (accent-insensitive)
    const tokStem = stemFrLight(tok);
    if (tokStem && text.includes(tokStem)) return true;
    
    // Variations
    for (const [base, variations] of Object.entries(TOKEN_VARIATIONS) as unknown as Array<[string, string[]]>) {
      const baseNorm = normalizeText(base);
      const vars = variations.map((v) => normalizeText(v));
      if ((vars.includes(tok) || vars.includes(tokStem)) && vars.some(v => text.includes(v))) {
        return true;
      }
      if ((vars.some(v => v === tok) || vars.some(v => v === tokStem)) && text.includes(baseNorm)) {
        return true;
      }
    }

    // Phrase canonical tokens can match as plain tokens too
    for (const p of PHRASE_SYNONYMS) {
      const canon = normalizeText(p.canonical);
      if (canon && (tok === canon || tokStem === canon) && text.includes(canon)) return true;
    }
    
    return false;
  }

  // Pour compatibilité avec l'ancien système (fallback)
  getCompatibleProfessorsOld(course: Course, professors: Professor[]): Professor[] {
    if (!this.config.enableScoring) {
      return professors.filter(p => !p.isArchived);
    }
    
    const matches = this.findCompatibleProfessors(course, professors);
    return matches.map(m => m.professor);
  }
}
