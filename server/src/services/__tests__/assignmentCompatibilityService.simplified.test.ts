import { describe, test, expect } from '@jest/globals';
import { isProfessorCompatibleWithCourse, CourseContext } from '../assignmentCompatibilityService.js';

describe('assignmentCompatibilityService - Tests Essentiels', () => {
  describe('isProfessorCompatibleWithCourse', () => {
    test('UC-S1: Professeur sans spécialité devrait être compatible avec tout cours', () => {
      const course: CourseContext = {
        code: 'MATH101',
        name: 'Mathématiques avancées',
        program: 'Sciences',
      };

      expect(isProfessorCompatibleWithCourse(null, course)).toBe(true);
      expect(isProfessorCompatibleWithCourse('', course)).toBe(true);
      expect(isProfessorCompatibleWithCourse('   ', course)).toBe(true);
    });

    test('UC-S3: Matching exact - spécialité correspond exactement au nom du cours', () => {
      const course: CourseContext = {
        code: 'MATH101',
        name: 'Cours de Mathématiques',
        program: 'Sciences',
      };

      expect(isProfessorCompatibleWithCourse('Mathématiques', course)).toBe(true);
    });

    test('UC-S5: Pas de matching - spécialité ne correspond pas au cours', () => {
      const course: CourseContext = {
        code: 'MATH101',
        name: 'Mathématiques avancées',
        program: 'Sciences',
      };

      expect(isProfessorCompatibleWithCourse('Physique', course)).toBe(false);
    });

    test('UC-S6: Insensibilité à la casse', () => {
      const course: CourseContext = {
        code: 'math101',
        name: 'mathématiques',
        program: 'sciences',
      };

      expect(isProfessorCompatibleWithCourse('MATHÉMATIQUES', course)).toBe(true);
      expect(isProfessorCompatibleWithCourse('Math', course)).toBe(true);
    });

    test('UC-S7: Gestion des accents français', () => {
      const course1: CourseContext = {
        name: 'Français avancé',
        code: 'FRA201',
        program: 'Lettres',
      };

      expect(isProfessorCompatibleWithCourse('Français', course1)).toBe(true);

      const course2: CourseContext = {
        name: 'Électronique',
        code: 'ELEC101',
        program: 'Génie',
      };

      expect(isProfessorCompatibleWithCourse('électronique', course2)).toBe(true);
    });
  });
});
