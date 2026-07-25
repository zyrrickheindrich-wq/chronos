import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

test('redirects to login when not authenticated', async () => {
  localStorage.removeItem('token');
  render(<App />);

  await waitFor(() => {
    expect(screen.getByRole('heading', { name: /connexion/i })).toBeInTheDocument();
  });
});
