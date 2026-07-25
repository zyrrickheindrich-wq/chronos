import { describe, test, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import {
  checkProfessorConflict,
  checkRoomConflict,
  hasProfessorAvailability,
  checkProfessorAvailability,
  TimeSlot,
  ConflictCheck,
} from '../conflictService.js';
import { pool } from '../../db.js';

describe('conflictService - Tests Essentiels', () => {
  let client: any;

  beforeAll(async () => {
    client = await pool.connect();
  });

  afterAll(async () => {
    client.release();
    await pool.end();
  });

  beforeEach(async () => {
    await client.query('BEGIN');
    await client.query('DELETE FROM assignments');
    await client.query('DELETE FROM plannings');
    await client.query('DELETE FROM professor_availability');
    await client.query('DELETE FROM professors WHERE id >= 9000');
    await client.query('DELETE FROM courses WHERE id >= 9000');
    await client.query('DELETE FROM rooms WHERE id >= 9000');
  });

  afterEach(async () => {
    await client.query('ROLLBACK');
  });

  describe('checkProfessorConflict', () => {
    test('UC-C1: Détecte conflit professeur - chevauchement début', async () => {
      const prof = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty) 
         VALUES ('Test', 'Prof', 'test@test.com', 'Math') RETURNING id`
      );
      const professorId = prof.rows[0].id;

      const course = await client.query(
        `INSERT INTO courses (code, name, program, duration_minutes, study_level, required_room_type) VALUES ('TEST101', 'Test', 'Test', 60, 'Niveau 1', 'CLASSROOM') RETURNING id`
      );
      const courseId = course.rows[0].id;

      const room = await client.query(
        `INSERT INTO rooms (name, capacity, type) VALUES ('Test Room', 30, 'CLASSROOM') RETURNING id`
      );
      const roomId = room.rows[0].id;

      const planning1 = await client.query(
        `INSERT INTO plannings (course_id, room_id, day_date, start_time, end_time, status)
         VALUES ($1, $2, '2026-03-24', '08:00', '10:00', 'PLANNED') RETURNING id`,
        [courseId, roomId]
      );

      await client.query(
        `INSERT INTO assignments (planning_id, professor_id)
         VALUES ($1, $2)`,
        [planning1.rows[0].id, professorId]
      );

      const check: ConflictCheck = {
        professorId,
        timeSlot: {
          date: '2026-03-24',
          startTime: '09:00',
          endTime: '11:00',
        },
      };

      const hasConflict = await checkProfessorConflict(client, check);
      expect(hasConflict).toBe(true);
    });

    test('UC-C4: Pas de conflit - créneaux consécutifs', async () => {
      const prof = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty) 
         VALUES ('Test', 'Prof4', 'test4@test.com', 'Math') RETURNING id`
      );
      const professorId = prof.rows[0].id;

      const course = await client.query(
        `INSERT INTO courses (code, name, program, duration_minutes, study_level, required_room_type) VALUES ('TEST104', 'Test', 'Test', 60, 'Niveau 1', 'CLASSROOM') RETURNING id`
      );
      const courseId = course.rows[0].id;

      const room = await client.query(
        `INSERT INTO rooms (name, capacity, type) VALUES ('Test Room 4', 30, 'CLASSROOM') RETURNING id`
      );
      const roomId = room.rows[0].id;

      const planning1 = await client.query(
        `INSERT INTO plannings (course_id, room_id, day_date, start_time, end_time, status)
         VALUES ($1, $2, '2026-03-24', '08:00', '10:00', 'PLANNED') RETURNING id`,
        [courseId, roomId]
      );

      await client.query(
        `INSERT INTO assignments (planning_id, professor_id)
         VALUES ($1, $2)`,
        [planning1.rows[0].id, professorId]
      );

      const check: ConflictCheck = {
        professorId,
        timeSlot: {
          date: '2026-03-24',
          startTime: '10:00',
          endTime: '12:00',
        },
      };

      const hasConflict = await checkProfessorConflict(client, check);
      expect(hasConflict).toBe(false);
    });
  });

  describe('checkRoomConflict', () => {
    test('UC-C7: Détecte conflit salle - chevauchement horaire', async () => {
      const course = await client.query(
        `INSERT INTO courses (code, name, program, duration_minutes, study_level, required_room_type) VALUES ('TEST107', 'Test', 'Test', 60, 'Niveau 1', 'CLASSROOM') RETURNING id`
      );
      const courseId = course.rows[0].id;

      const room = await client.query(
        `INSERT INTO rooms (name, capacity, type) VALUES ('Test Room 7', 30, 'CLASSROOM') RETURNING id`
      );
      const roomId = room.rows[0].id;

      await client.query(
        `INSERT INTO plannings (course_id, room_id, day_date, start_time, end_time, status)
         VALUES ($1, $2, '2026-03-24', '08:00', '10:00', 'PLANNED')`,
        [courseId, roomId]
      );

      const timeSlot: TimeSlot = {
        date: '2026-03-24',
        startTime: '09:00',
        endTime: '11:00',
      };

      const hasConflict = await checkRoomConflict(client, roomId, timeSlot);
      expect(hasConflict).toBe(true);
    });
  });

  describe('hasProfessorAvailability', () => {
    test('UC-C8: Professeur a des disponibilités définies', async () => {
      const prof = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty) 
         VALUES ('Test', 'Prof8', 'test8@test.com', 'Math') RETURNING id`
      );
      const professorId = prof.rows[0].id;

      await client.query(
        `INSERT INTO professor_availability (professor_id, day_date, start_time, end_time)
         VALUES ($1, '2026-03-24', '08:00', '12:00')`,
        [professorId]
      );

      const hasAvailability = await hasProfessorAvailability(client, professorId, '2026-03-24');
      expect(hasAvailability).toBe(true);
    });
  });

  describe('checkProfessorAvailability', () => {
    test('UC-C10: Professeur disponible pour le créneau', async () => {
      const prof = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty) 
         VALUES ('Test', 'Prof10', 'test10@test.com', 'Math') RETURNING id`
      );
      const professorId = prof.rows[0].id;

      await client.query(
        `INSERT INTO professor_availability (professor_id, day_date, start_time, end_time)
         VALUES ($1, '2026-03-24', '08:00', '12:00')`,
        [professorId]
      );

      const timeSlot: TimeSlot = {
        date: '2026-03-24',
        startTime: '09:00',
        endTime: '11:00',
      };

      const isAvailable = await checkProfessorAvailability(client, professorId, timeSlot);
      expect(isAvailable).toBe(true);
    });
  });
});
