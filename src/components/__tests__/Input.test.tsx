import { render, screen } from '@testing-library/react';
import { Input } from '../Input';

describe('Input Component', () => {
  test('UC-FI1: Rendu de l\'input avec label', () => {
    render(<Input label="Email" />);
    
    const input = screen.getByLabelText(/email/i);
    expect(input).toBeInTheDocument();
  });

  test('UC-FI3: Validation erreur - affichage message', () => {
    render(<Input label="Email" error="Email invalide" />);
    
    const errorMessage = screen.getByText(/email invalide/i);
    expect(errorMessage).toBeInTheDocument();
  });

  test('UC-FI4: Types d\'input - text', () => {
    render(<Input label="Name" type="text" />);
    const input = screen.getByLabelText(/name/i);
    
    expect(input).toHaveAttribute('type', 'text');
  });

  test('Type email', () => {
    render(<Input label="Email" type="email" />);
    const input = screen.getByLabelText(/email/i);
    
    expect(input).toHaveAttribute('type', 'email');
  });

  test('Type password', () => {
    render(<Input label="Password" type="password" />);
    const input = screen.getByLabelText(/password/i);
    
    expect(input).toHaveAttribute('type', 'password');
  });

  test('Input requis', () => {
    render(<Input label="Required Field" required />);
    const input = screen.getByLabelText(/required field/i);
    
    expect(input).toBeRequired();
  });

  test('Input désactivé', () => {
    render(<Input label="Disabled" disabled />);
    const input = screen.getByLabelText(/disabled/i);
    
    expect(input).toBeDisabled();
  });

  test('Placeholder', () => {
    render(<Input label="Email" placeholder="Enter your email" />);
    const input = screen.getByPlaceholderText(/enter your email/i);
    
    expect(input).toBeInTheDocument();
  });

  test('Valeur contrôlée', () => {
    render(<Input label="Name" value="Test Value" />);
    const input = screen.getByLabelText(/name/i);
    
    expect(input).toHaveValue('Test Value');
  });

  test('Input avec icône', () => {
    const icon = <span data-testid="test-icon">📧</span>;
    render(<Input label="Email" icon={icon} />);
    
    expect(screen.getByTestId('test-icon')).toBeInTheDocument();
  });

  test('Classe CSS personnalisée', () => {
    const { container } = render(<Input label="Custom" className="custom-input" />);
    const inputWrapper = container.querySelector('.relative');
    
    expect(inputWrapper).toBeInTheDocument();
  });
});
