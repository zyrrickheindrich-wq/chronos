import { describe, test, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import app from '../../app.js';
import { pool } from '../../db.js';
import bcrypt from 'bcryptjs';

describe('Tests d\'Intégration - Authentification', () => {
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
    await client.query('DELETE FROM users WHERE email LIKE \'%test-auth-simple%\'');

    const hashedPassword = await bcrypt.hash('password123', 10);
    const result = await client.query(
      `INSERT INTO users (email, password_hash, role, is_archived) 
       VALUES ($1, $2, $3, $4) RETURNING id`,
      ['test-auth-simple@example.com', hashedPassword, 'admin', false]
    );
    testUserId = result.rows[0].id;
  });

  afterEach(async () => {
    await client.query('DELETE FROM users WHERE email LIKE \'%test-auth-simple%\'');
  });

  test('IT-A1: Login réussi avec identifiants valides', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test-auth-simple@example.com',
        password: 'password123',
      });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('token');
    expect(response.body).toHaveProperty('user');
    expect(response.body.user).toHaveProperty('email', 'test-auth-simple@example.com');
    expect(response.body.user).toHaveProperty('role', 'admin');
  });

  test('IT-A2: Login échoue avec mot de passe incorrect', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test-auth-simple@example.com',
        password: 'wrongpassword',
      });

    expect(response.status).toBe(401);
    expect(response.body).toHaveProperty('message', 'Identifiants invalides.');
  });

  test('IT-A3: Récupération profil utilisateur avec token valide', async () => {
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test-auth-simple@example.com',
        password: 'password123',
      });
    
    const authToken = loginResponse.body.token;

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('id', testUserId);
    expect(response.body).toHaveProperty('email', 'test-auth-simple@example.com');
    expect(response.body).toHaveProperty('role', 'admin');
  });
});
