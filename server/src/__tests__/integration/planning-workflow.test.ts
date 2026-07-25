import { describe, test, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import app from '../../app.js';
import { pool } from '../../db.js';
import bcrypt from 'bcryptjs';

describe('Planning Workflow Integration Tests', () => {
  let client: any;
  let authToken: string;
  let courseId: number;
  let roomId: number;

  beforeAll(async () => {
    client = await pool.connect();
  });

  afterAll(async () => {
    client.release();
    await pool.end();
  });

  beforeEach(async () => {
    await client.query('BEGIN');
    await client.query('DELETE FROM plannings WHERE course_id >= 9000');
    await client.query('DELETE FROM courses WHERE id >= 9000');
    await client.query('DELETE FROM rooms WHERE id >= 9000');
    await client.query('DELETE FROM users WHERE email LIKE \'%test-planning%\'');

    const hashedPassword = await bcrypt.hash('password123', 10);
    await client.query(
      `INSERT INTO users (email, password_hash, role, is_archived) 
       VALUES ($1, $2, $3, $4)`,
      ['test-planning@example.com', hashedPassword, 'ra', false]
    );

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test-planning@example.com',
        password: 'password123',
      });
    authToken = loginResponse.body.token;

    const courseResult = await client.query(
      `INSERT INTO courses (code, name, program, duration_minutes, study_level, required_room_type) 
       VALUES ('TEST' || FLOOR(RANDOM() * 100000), 'Physique générale', 'Sciences', 120, 'Niveau 1', 'LAB') RETURNING id`
    );
    courseId = courseResult.rows[0].id;

    const roomResult = await client.query(
      `INSERT INTO rooms (name, capacity, room_type) 
       VALUES ('Labo B202', 25, 'LAB') RETURNING id`
    );
    roomId = roomResult.rows[0].id;
  });

  afterEach(async () => {
    await client.query('ROLLBACK');
  });

  describe('IT-P1: Création planification complète', () => {
    test('Création réussie sans conflit', async () => {
      const response = await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '10:00',
          endTime: '12:00',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('courseId', courseId);
      expect(response.body).toHaveProperty('roomId', roomId);
      expect(response.body).toHaveProperty('status', 'SCHEDULED');
    });

    test('Rejet création avec conflit de salle', async () => {
      await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '10:00',
          endTime: '12:00',
        });

      const response = await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '11:00',
          endTime: '13:00',
        });

      expect(response.status).toBe(409);
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('salle');
    });

    test('Création réussie - créneaux consécutifs même salle', async () => {
      await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '08:00',
          endTime: '10:00',
        });

      const response = await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '10:00',
          endTime: '12:00',
        });

      expect(response.status).toBe(201);
    });
  });

  describe('IT-P2: Modification planification', () => {
    test('Modification horaire sans conflit', async () => {
      const createResponse = await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '08:00',
          endTime: '10:00',
        });

      const planningId = createResponse.body.id;

      const updateResponse = await request(app)
        .put(`/api/plannings/${planningId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          startTime: '14:00',
          endTime: '16:00',
        });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body).toHaveProperty('startTime', '14:00:00');
      expect(updateResponse.body).toHaveProperty('endTime', '16:00:00');
    });

    test('Rejet modification avec nouveau conflit', async () => {
      const planning1Response = await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '08:00',
          endTime: '10:00',
        });

      const planning2Response = await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '14:00',
          endTime: '16:00',
        });

      const planning1Id = planning1Response.body.id;

      const updateResponse = await request(app)
        .put(`/api/plannings/${planning1Id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          startTime: '15:00',
          endTime: '17:00',
        });

      expect(updateResponse.status).toBe(409);
      expect(updateResponse.body.message).toContain('salle');
    });
  });

  describe('IT-P3: Annulation planification', () => {
    test('Annulation réussie', async () => {
      const createResponse = await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '08:00',
          endTime: '10:00',
        });

      const planningId = createResponse.body.id;

      const cancelResponse = await request(app)
        .patch(`/api/plannings/${planningId}/cancel`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(cancelResponse.status).toBe(200);
      expect(cancelResponse.body).toHaveProperty('status', 'CANCELLED');

      const checkResult = await client.query(
        'SELECT status FROM plannings WHERE id = $1',
        [planningId]
      );
      expect(checkResult.rows[0].status).toBe('CANCELLED');
    });

    test('Planning annulé ne crée pas de conflit', async () => {
      const planning1Response = await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '08:00',
          endTime: '10:00',
        });

      const planning1Id = planning1Response.body.id;

      await request(app)
        .patch(`/api/plannings/${planning1Id}/cancel`)
        .set('Authorization', `Bearer ${authToken}`);

      const planning2Response = await request(app)
        .post('/api/plannings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          courseId,
          roomId,
          dayDate: '2026-03-26',
          startTime: '09:00',
          endTime: '11:00',
        });

      expect(planning2Response.status).toBe(201);
    });
  });
});
