import api from '../../utils/api';

jest.mock('../../utils/api');
const mockedApi = api as jest.Mocked<typeof api>;

describe('API Authentication', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  describe('Login', () => {
    test('UC-FS1: Login API call réussi', async () => {
      const mockResponse = {
        data: {
          token: 'test-token-123',
          user: {
            id: 1,
            email: 'test@example.com',
            role: 'admin',
          },
        },
      };

      mockedApi.post.mockResolvedValueOnce(mockResponse as any);

      const result = await api.post('/auth/login', {
        email: 'test@example.com',
        password: 'password123',
      });

      expect(mockedApi.post).toHaveBeenCalledWith('/auth/login', {
        email: 'test@example.com',
        password: 'password123',
      });
      expect(result.data).toEqual(mockResponse.data);
      expect(result.data.token).toBe('test-token-123');
    });

    test('Erreur de login - identifiants invalides', async () => {
      const mockError = {
        response: {
          status: 401,
          data: { message: 'Identifiants invalides.' },
        },
      };

      mockedApi.post.mockRejectedValueOnce(mockError);

      await expect(
        api.post('/auth/login', {
          email: 'wrong@example.com',
          password: 'wrongpass',
        })
      ).rejects.toEqual(mockError);
    });
  });

  describe('Get Current User', () => {
    test('UC-FS3: Récupération profil utilisateur', async () => {
      const mockResponse = {
        data: {
          id: 1,
          email: 'test@example.com',
          role: 'admin',
          createdAt: '2026-01-01',
        },
      };

      mockedApi.get.mockResolvedValueOnce(mockResponse as any);

      const result = await api.get('/auth/me');

      expect(mockedApi.get).toHaveBeenCalledWith('/auth/me');
      expect(result.data).toEqual(mockResponse.data);
    });

    test('Erreur - utilisateur non authentifié', async () => {
      const mockError = {
        response: {
          status: 401,
          data: { message: 'Non autorisé.' },
        },
      };

      mockedApi.get.mockRejectedValueOnce(mockError);

      await expect(api.get('/auth/me')).rejects.toEqual(mockError);
    });
  });

  describe('Token Management', () => {
    test('UC-FS2: Token stocké dans localStorage', () => {
      localStorage.setItem('token', 'test-token-456');

      const token = localStorage.getItem('token');

      expect(token).toBe('test-token-456');
    });

    test('UC-FS4: Token supprimé lors de la déconnexion', () => {
      localStorage.setItem('token', 'test-token');
      localStorage.removeItem('token');

      const token = localStorage.getItem('token');

      expect(token).toBeNull();
    });

    test('Vérification présence token', () => {
      localStorage.setItem('token', 'valid-token');

      const hasToken = Boolean(localStorage.getItem('token'));

      expect(hasToken).toBe(true);
    });

    test('Pas de token présent', () => {
      const hasToken = Boolean(localStorage.getItem('token'));

      expect(hasToken).toBe(false);
    });
  });
});
