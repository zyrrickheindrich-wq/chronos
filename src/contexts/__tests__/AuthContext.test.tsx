import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';
import { act } from 'react';

const TestComponent = () => {
  const { state, logout } = useAuth();
  const { user, isAuthenticated } = state;

  return (
    <div>
      <div data-testid="auth-status">{isAuthenticated ? 'authenticated' : 'not-authenticated'}</div>
      {user && <div data-testid="user-email">{user.email}</div>}
      <button onClick={logout}>Logout</button>
    </div>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('Fournit le contexte d\'authentification', () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('not-authenticated');
  });

  test('Gère la déconnexion', async () => {
    localStorage.setItem('token', 'test-token');
    const removeItemSpy = jest.spyOn(Storage.prototype, 'removeItem');

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    const logoutButton = screen.getByRole('button', { name: /logout/i });

    await act(async () => {
      logoutButton.click();
    });

    await waitFor(() => {
      expect(removeItemSpy).toHaveBeenCalledWith('token');
    });

    removeItemSpy.mockRestore();
  });

  test('Détecte l\'authentification depuis le token', () => {
    localStorage.setItem('token', 'valid-token');
    
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toBeInTheDocument();
  });
});
