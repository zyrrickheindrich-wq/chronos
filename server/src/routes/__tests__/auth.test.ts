import { describe, test, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import app from '../../app.js';
import { pool } from '../../db.js';
import bcrypt from 'bcryptjs';

describe('Auth Routes', () => {
  let client: any;
  let testUserId: number;

  beforeAll(async () => {
    client = await pool.connect();
  });

  afterAll(async () => {
    client.release();
    await pool.end();
  });

  beforeEach(async () => {
    await client.query('BEGIN');
    await client.query('DELETE FROM users WHERE email LIKE \'%test-auth%\'');

    const hashedPassword = await bcrypt.hash('password123', 10);
    const result = await client.query(
      `INSERT INTO users (email, password_hash, role, is_archived) 
       VALUES ($1, $2, $3, $4) RETURNING id`,
      ['test-auth@example.com', hashedPassword, 'admin', false]
    );
    testUserId = result.rows[0].id;
  });

  afterEach(async () => {
    await client.query('ROLLBACK');
  });

  describe('POST /api/auth/login', () => {
    test('UC-A1: Login réussi avec identifiants valides', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-auth@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user).toHaveProperty('email', 'test-auth@example.com');
      expect(response.body.user).toHaveProperty('role', 'admin');
    });

    test('UC-A2: Login échoue avec email invalide', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'invalid-email',
          password: 'password123',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Payload invalide.');
    });

    test('UC-A3: Login échoue avec mot de passe incorrect', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-auth@example.com',
          password: 'wrongpassword',
        });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message', 'Identifiants invalides.');
    });

    test('UC-A4: Login échoue pour utilisateur archivé', async () => {
      await client.query(
        'UPDATE users SET is_archived = true WHERE id = $1',
        [testUserId]
      );

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-auth@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message', 'Identifiants invalides.');
    });

    test('Login échoue avec email inexistant', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message', 'Identifiants invalides.');
    });

    test('Login échoue sans payload', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Payload invalide.');
    });
  });

  describe('GET /api/auth/me', () => {
    let authToken: string;

    beforeEach(async () => {
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-auth@example.com',
          password: 'password123',
        });
      authToken = loginResponse.body.token;
    });

    test('UC-A5: Récupération profil utilisateur avec token valide', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('id', testUserId);
      expect(response.body).toHaveProperty('email', 'test-auth@example.com');
      expect(response.body).toHaveProperty('role', 'admin');
      expect(response.body).toHaveProperty('createdAt');
    });

    test('UC-A6: Profil échoue sans token', async () => {
      const response = await request(app)
        .get('/api/auth/me');

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message', 'Non autorisé.');
    });

    test('UC-A7: Profil échoue avec token invalide', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message', 'Non autorisé.');
    });

    test('Profil échoue pour utilisateur supprimé', async () => {
      await client.query(
        'UPDATE users SET is_archived = true WHERE id = $1',
        [testUserId]
      );

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('message', 'Utilisateur introuvable.');
    });
  });
});
