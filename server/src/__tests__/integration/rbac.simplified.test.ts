import { describe, test, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import app from '../../app.js';
import { pool } from '../../db.js';
import bcrypt from 'bcryptjs';

describe('Tests d\'Intégration - RBAC (Contrôle d\'Accès)', () => {
  let client: any;
  let adminToken: string;
  let raToken: string;

  beforeAll(async () => {
    client = await pool.connect();
  });

  afterAll(async () => {
    client.release();
    await pool.end();
  });

  beforeEach(async () => {
    await client.query('DELETE FROM users WHERE email LIKE \'%test-rbac-simple%\'');

    const hashedPassword = await bcrypt.hash('password123', 10);
    
    await client.query(
      `INSERT INTO users (email, password_hash, role, is_archived) 
       VALUES ($1, $2, $3, $4)`,
      ['test-rbac-simple-admin@example.com', hashedPassword, 'admin', false]
    );

    await client.query(
      `INSERT INTO users (email, password_hash, role, is_archived) 
       VALUES ($1, $2, $3, $4)`,
      ['test-rbac-simple-ra@example.com', hashedPassword, 'ra', false]
    );

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test-rbac-simple-admin@example.com',
        password: 'password123',
      });
    adminToken = adminLogin.body.token;

    const raLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test-rbac-simple-ra@example.com',
        password: 'password123',
      });
    raToken = raLogin.body.token;
  });

  afterEach(async () => {
    await client.query('DELETE FROM users WHERE email LIKE \'%test-rbac-simple%\'');
  });

  test('IT-R1: Accès refusé sans authentification', async () => {
    const response = await request(app)
      .get('/api/courses');

    expect(response.status).toBe(401);
    expect(response.body).toHaveProperty('message');
  });

  test('IT-R2: Authentification réussie pour admin', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('email', 'test-rbac-simple-admin@example.com');
    expect(response.body).toHaveProperty('role', 'admin');
  });
});
