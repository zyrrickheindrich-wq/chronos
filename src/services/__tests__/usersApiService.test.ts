import { usersService, CreateUserData, UpdateUserData } from '../usersApiService';
import api from '../../utils/api';

jest.mock('../../utils/api');
const mockedApi = api as jest.Mocked<typeof api>;

describe('usersApiService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getUsers', () => {
    test('Récupération de la liste des utilisateurs', async () => {
      const mockApiResponse = [
        { id: 1, email: 'user1@example.com', role: 'admin', created_at: '2026-01-01' },
        { id: 2, email: 'user2@example.com', role: 'ra', created_at: '2026-01-02' },
      ];

      mockedApi.get.mockResolvedValueOnce({ data: mockApiResponse } as any);

      const result = await usersService.getUsers();

      expect(mockedApi.get).toHaveBeenCalledWith('/users');
      expect(result).toHaveLength(2);
      expect(result[0]).toHaveProperty('id', '1');
      expect(result[0]).toHaveProperty('email', 'user1@example.com');
      expect(result[0]).toHaveProperty('role', 'admin');
    });

    test('Gestion erreur lors de la récupération', async () => {
      const mockError = {
        response: {
          status: 500,
          data: { message: 'Erreur serveur' },
        },
      };

      mockedApi.get.mockRejectedValueOnce(mockError);

      await expect(usersService.getUsers()).rejects.toEqual(mockError);
    });
  });

  describe('createUser', () => {
    test('Création d\'un utilisateur', async () => {
      const newUser: CreateUserData = {
        email: 'new@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        role: 'ra',
      };

      const mockApiResponse = {
        id: 3,
        email: 'new@example.com',
        first_name: 'John',
        last_name: 'Doe',
        role: 'ra',
        created_at: '2026-03-24',
      };

      mockedApi.post.mockResolvedValueOnce({ data: mockApiResponse } as any);

      const result = await usersService.createUser(newUser);

      expect(mockedApi.post).toHaveBeenCalledWith('/users', newUser);
      expect(result).toHaveProperty('id', '3');
      expect(result).toHaveProperty('email', 'new@example.com');
      expect(result).toHaveProperty('firstName', 'John');
    });

    test('Erreur création - email déjà utilisé', async () => {
      const mockError = {
        response: {
          status: 409,
          data: { message: 'Cet email est déjà utilisé.' },
        },
      };

      mockedApi.post.mockRejectedValueOnce(mockError);

      const newUser: CreateUserData = {
        email: 'existing@example.com',
        password: 'pass',
        firstName: 'Test',
        lastName: 'User',
        role: 'ra',
      };

      await expect(usersService.createUser(newUser)).rejects.toEqual(mockError);
    });
  });

  describe('updateUser', () => {
    test('Mise à jour d\'un utilisateur', async () => {
      const updateData: UpdateUserData = {
        email: 'updated@example.com',
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'admin',
      };

      const mockApiResponse = {
        id: 1,
        email: 'updated@example.com',
        first_name: 'Jane',
        last_name: 'Smith',
        role: 'admin',
        created_at: '2026-01-01',
      };

      mockedApi.put.mockResolvedValueOnce({ data: mockApiResponse } as any);

      const result = await usersService.updateUser('1', updateData);

      expect(mockedApi.put).toHaveBeenCalledWith('/users/1', updateData);
      expect(result).toHaveProperty('email', 'updated@example.com');
      expect(result).toHaveProperty('firstName', 'Jane');
    });
  });

  describe('archiveUser', () => {
    test('Archivage d\'un utilisateur', async () => {
      const mockApiResponse = {
        id: 1,
        email: 'user@example.com',
        role: 'ra',
        created_at: '2026-01-01',
        is_archived: true,
        archived_at: '2026-03-24',
      };

      mockedApi.patch.mockResolvedValueOnce({ data: mockApiResponse } as any);

      const result = await usersService.archiveUser('1');

      expect(mockedApi.patch).toHaveBeenCalledWith('/users/1/archive');
      expect(result).toHaveProperty('isArchived', true);
    });

    test('Erreur archivage - utilisateur non trouvé', async () => {
      const mockError = {
        response: {
          status: 404,
          data: { message: 'Utilisateur introuvable.' },
        },
      };

      mockedApi.patch.mockRejectedValueOnce(mockError);

      await expect(usersService.archiveUser('999')).rejects.toEqual(mockError);
    });
  });

  describe('updatePassword', () => {
    test('Mise à jour du mot de passe', async () => {
      mockedApi.patch.mockResolvedValueOnce({ data: {} } as any);

      await usersService.updatePassword('1', 'newPassword123');

      expect(mockedApi.patch).toHaveBeenCalledWith('/users/1/password', { password: 'newPassword123' });
    });
  });

  describe('unarchiveUser', () => {
    test('Désarchivage d\'un utilisateur', async () => {
      const mockApiResponse = {
        id: 1,
        email: 'user@example.com',
        role: 'ra',
        created_at: '2026-01-01',
        is_archived: false,
      };

      mockedApi.patch.mockResolvedValueOnce({ data: mockApiResponse } as any);

      const result = await usersService.unarchiveUser('1');

      expect(mockedApi.patch).toHaveBeenCalledWith('/users/1/unarchive');
      expect(result).toHaveProperty('isArchived', false);
    });
  });
});
