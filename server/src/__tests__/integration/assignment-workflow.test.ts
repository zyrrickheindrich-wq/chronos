import { describe, test, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import app from '../../app.js';
import { pool } from '../../db.js';
import bcrypt from 'bcryptjs';

describe('Assignment Workflow Integration Tests', () => {
  let client: any;
  let authToken: string;
  let courseId: number;
  let roomId: number;
  let planningId: number;

  beforeAll(async () => {
    client = await pool.connect();
  });

  afterAll(async () => {
    client.release();
    await pool.end();
  });

  beforeEach(async () => {
    await client.query('BEGIN');
    await client.query('DELETE FROM assignments WHERE planning_id IN (SELECT id FROM plannings WHERE course_id >= 9000)');
    await client.query('DELETE FROM plannings WHERE course_id >= 9000');
    await client.query('DELETE FROM professor_availability WHERE professor_id >= 9000');
    await client.query('DELETE FROM professors WHERE id >= 9000');
    await client.query('DELETE FROM courses WHERE id >= 9000');
    await client.query('DELETE FROM rooms WHERE id >= 9000');
    await client.query('DELETE FROM users WHERE email LIKE \'%test-integration%\'');

    const hashedPassword = await bcrypt.hash('password123', 10);
    await client.query(
      `INSERT INTO users (email, password_hash, role, is_archived) 
       VALUES ($1, $2, $3, $4)`,
      ['test-integration@example.com', hashedPassword, 'ra', false]
    );

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test-integration@example.com',
        password: 'password123',
      });
    authToken = loginResponse.body.token;

    const courseResult = await client.query(
      `INSERT INTO courses (code, name, program, duration_minutes, study_level, required_room_type) 
       VALUES ('TEST' || FLOOR(RANDOM() * 100000), 'Mathématiques avancées', 'Sciences', 90, 'Niveau 1', 'CLASSROOM') RETURNING id`
    );
    courseId = courseResult.rows[0].id;

    const roomResult = await client.query(
      `INSERT INTO rooms (name, capacity, room_type) 
       VALUES ('Salle A101', 30, 'CLASSROOM') RETURNING id`
    );
    roomId = roomResult.rows[0].id;

    const planningResult = await client.query(
      `INSERT INTO plannings (course_id, room_id, day_date, start_time, end_time, status)
       VALUES ($1, $2, '2026-03-25', '08:00', '10:00', 'SCHEDULED') RETURNING id`,
      [courseId, roomId]
    );
    planningId = planningResult.rows[0].id;
  });

  afterEach(async () => {
    await client.query('ROLLBACK');
  });

  describe('IT-A1: Affectation compatible', () => {
    test('Affectation réussie avec professeur compatible', async () => {
      const profResult = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty)
         VALUES ('Jean', 'Dupont', 'jean.dupont@test.com', 'Mathématiques') RETURNING id`
      );
      const professorId = profResult.rows[0].id;

      const response = await request(app)
        .post('/api/assignments')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          planningId,
          professorId,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('planningId', planningId);
      expect(response.body).toHaveProperty('professorId', professorId);
    });
  });

  describe('IT-A2: Affectation incompatible', () => {
    test('Rejet affectation avec professeur incompatible', async () => {
      const profResult = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty)
         VALUES ('Marie', 'Martin', 'marie.martin@test.com', 'Physique') RETURNING id`
      );
      const professorId = profResult.rows[0].id;

      const response = await request(app)
        .post('/api/assignments')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          planningId,
          professorId,
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('incompatible');
    });
  });

  describe('IT-A3: Conflit horaire professeur', () => {
    test('Rejet affectation avec conflit horaire', async () => {
      const profResult = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty)
         VALUES ('Pierre', 'Durand', 'pierre.durand@test.com', 'Mathématiques') RETURNING id`
      );
      const professorId = profResult.rows[0].id;

      await request(app)
        .post('/api/assignments')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          planningId,
          professorId,
        });

      const planning2Result = await client.query(
        `INSERT INTO plannings (course_id, room_id, day_date, start_time, end_time, status)
         VALUES ($1, $2, '2026-03-25', '09:00', '11:00', 'SCHEDULED') RETURNING id`,
        [courseId, roomId]
      );
      const planning2Id = planning2Result.rows[0].id;

      const response = await request(app)
        .post('/api/assignments')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          planningId: planning2Id,
          professorId,
        });

      expect(response.status).toBe(409);
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('conflit');
    });
  });

  describe('IT-A4: Disponibilité professeur', () => {
    test('Rejet affectation hors disponibilité', async () => {
      const profResult = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty)
         VALUES ('Sophie', 'Bernard', 'sophie.bernard@test.com', 'Mathématiques') RETURNING id`
      );
      const professorId = profResult.rows[0].id;

      await client.query(
        `INSERT INTO professor_availability (professor_id, day_date, start_time, end_time)
         VALUES ($1, '2026-03-25', '14:00', '18:00')`,
        [professorId]
      );

      const response = await request(app)
        .post('/api/assignments')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          planningId,
          professorId,
        });

      expect(response.status).toBe(409);
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('disponible');
    });

    test('Affectation réussie dans disponibilité', async () => {
      const profResult = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty)
         VALUES ('Luc', 'Petit', 'luc.petit@test.com', 'Mathématiques') RETURNING id`
      );
      const professorId = profResult.rows[0].id;

      await client.query(
        `INSERT INTO professor_availability (professor_id, day_date, start_time, end_time)
         VALUES ($1, '2026-03-25', '08:00', '12:00')`,
        [professorId]
      );

      const response = await request(app)
        .post('/api/assignments')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          planningId,
          professorId,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
    });
  });

  describe('IT-A5: Modification affectation', () => {
    test('Modification réussie avec nouveau professeur compatible', async () => {
      const prof1Result = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty)
         VALUES ('Anne', 'Dubois', 'anne.dubois@test.com', 'Mathématiques') RETURNING id`
      );
      const professor1Id = prof1Result.rows[0].id;

      const createResponse = await request(app)
        .post('/api/assignments')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          planningId,
          professorId: professor1Id,
        });

      const assignmentId = createResponse.body.id;

      const prof2Result = await client.query(
        `INSERT INTO professors (first_name, last_name, email, specialty)
         VALUES ('Marc', 'Leroy', 'marc.leroy@test.com', 'Mathématiques et Algèbre') RETURNING id`
      );
      const professor2Id = prof2Result.rows[0].id;

      const updateResponse = await request(app)
        .put(`/api/assignments/${assignmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          professorId: professor2Id,
        });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body).toHaveProperty('professorId', professor2Id);
    });
  });
});
