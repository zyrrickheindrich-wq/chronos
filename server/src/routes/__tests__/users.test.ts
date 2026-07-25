import { describe, test, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import app from '../../app.js';
import { pool } from '../../db.js';
import bcrypt from 'bcryptjs';

describe('Users Routes', () => {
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
    await client.query('BEGIN');
    await client.query('DELETE FROM users WHERE email LIKE \'%test-users%\'');

    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const adminResult = await client.query(
      `INSERT INTO users (email, password_hash, role, is_archived) 
       VALUES ($1, $2, $3, $4) RETURNING id`,
      ['test-users-admin@example.com', hashedPassword, 'admin', false]
    );

    const raResult = await client.query(
      `INSERT INTO users (email, password_hash, role, is_archived) 
       VALUES ($1, $2, $3, $4) RETURNING id`,
      ['test-users-ra@example.com', hashedPassword, 'ra', false]
    );

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test-users-admin@example.com',
        password: 'password123',
      });
    adminToken = adminLogin.body.token;

    const raLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test-users-ra@example.com',
        password: 'password123',
      });
    raToken = raLogin.body.token;
  });

  afterEach(async () => {
    await client.query('ROLLBACK');
  });

  describe('POST /api/users', () => {
    test('UC-U1: Admin peut créer un utilisateur', async () => {
      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'test-users-new@example.com',
          password: 'newpassword123',
          role: 'ra',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('email', 'test-users-new@example.com');
      expect(response.body).toHaveProperty('role', 'ra');
    });

    test('UC-U2: RA ne peut pas créer un utilisateur', async () => {
      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${raToken}`)
        .send({
          email: 'test-users-forbidden@example.com',
          password: 'password123',
          role: 'ra',
        });

      expect(response.status).toBe(403);
      expect(response.body).toHaveProperty('message', 'Accès interdit.');
    });

    test('UC-U3: Création échoue avec email déjà existant', async () => {
      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'test-users-admin@example.com',
          password: 'password123',
          role: 'admin',
        });

      expect(response.status).toBe(409);
      expect(response.body).toHaveProperty('message', 'Cet email est déjà utilisé.');
    });

    test('Création échoue sans authentification', async () => {
      const response = await request(app)
        .post('/api/users')
        .send({
          email: 'test-users-noauth@example.com',
          password: 'password123',
          role: 'ra',
        });

      expect(response.status).toBe(401);
    });

    test('Création échoue avec données invalides', async () => {
      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'invalid-email',
          password: '123',
          role: 'invalid-role',
        });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/users', () => {
    test('UC-U4: Liste des utilisateurs accessible par admin', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      
      const user = response.body.find((u: any) => u.email === 'test-users-admin@example.com');
      expect(user).toBeDefined();
      expect(user).toHaveProperty('id');
      expect(user).toHaveProperty('email');
      expect(user).toHaveProperty('role');
      expect(user).not.toHaveProperty('password_hash');
    });

    test('Liste des utilisateurs accessible par RA', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${raToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    test('Liste échoue sans authentification', async () => {
      const response = await request(app)
        .get('/api/users');

      expect(response.status).toBe(401);
    });
  });

  describe('PUT /api/users/:id', () => {
    let userId: number;

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const result = await client.query(
        `INSERT INTO users (email, password_hash, role, is_archived) 
         VALUES ($1, $2, $3, $4) RETURNING id`,
        ['test-users-update@example.com', hashedPassword, 'ra', false]
      );
      userId = result.rows[0].id;
    });

    test('UC-U5: Admin peut mettre à jour un utilisateur', async () => {
      const response = await request(app)
        .put(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'test-users-updated@example.com',
          role: 'admin',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('email', 'test-users-updated@example.com');
      expect(response.body).toHaveProperty('role', 'admin');
    });

    test('RA ne peut pas mettre à jour un utilisateur', async () => {
      const response = await request(app)
        .put(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${raToken}`)
        .send({
          email: 'test-users-forbidden@example.com',
        });

      expect(response.status).toBe(403);
    });

    test('Mise à jour échoue avec email déjà utilisé', async () => {
      const response = await request(app)
        .put(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'test-users-admin@example.com',
        });

      expect(response.status).toBe(409);
    });
  });

  describe('DELETE /api/users/:id', () => {
    let userId: number;

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const result = await client.query(
        `INSERT INTO users (email, password_hash, role, is_archived) 
         VALUES ($1, $2, $3, $4) RETURNING id`,
        ['test-users-delete@example.com', hashedPassword, 'ra', false]
      );
      userId = result.rows[0].id;
    });

    test('UC-U6: Admin peut archiver un utilisateur', async () => {
      const response = await request(app)
        .delete(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Utilisateur archivé avec succès.');

      const checkResult = await client.query(
        'SELECT is_archived FROM users WHERE id = $1',
        [userId]
      );
      expect(checkResult.rows[0].is_archived).toBe(true);
    });

    test('RA ne peut pas archiver un utilisateur', async () => {
      const response = await request(app)
        .delete(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${raToken}`);

      expect(response.status).toBe(403);
    });
  });
});
