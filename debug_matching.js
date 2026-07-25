const { ProfessorMatchingService, DEFAULT_CONFIG } = require('./src/services/professorMatchingService.ts');

const service = new ProfessorMatchingService({ ...DEFAULT_CONFIG, minScoreThreshold: 0 });
const course = { 
  id: '12', 
  code: 'DB101', 
  name: 'Base de données', 
  program: 'Informatique', 
  studyLevel: '2', 
  duration: 180, 
  requiredRoomType: 'labo', 
  isArchived: false 
};

const professors = [
  { id: '5', firstName: 'Nadia', lastName: 'Robert', email: '', specialty: 'Base de données', availability: [], isArchived: false },
  { id: '3', firstName: 'Lucas', lastName: 'Bernard', email: '', specialty: 'Informatique', availability: [], isArchived: false }
];

const matches = service.findCompatibleProfessors(course, professors);
console.log('Matches with threshold 0:', matches.map(m => ({ 
  id: m.professor.id, 
  name: m.professor.firstName + ' ' + m.professor.lastName, 
  score: m.score, 
  tokens: m.matchedTokens, 
  domains: m.matchedDomains 
})));

// Test with default threshold
const defaultService = new ProfessorMatchingService(DEFAULT_CONFIG);
const defaultMatches = defaultService.findCompatibleProfessors(course, professors);
console.log('Matches with default threshold (30):', defaultMatches.length);
