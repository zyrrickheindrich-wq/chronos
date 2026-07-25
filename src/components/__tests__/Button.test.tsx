import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../Button';

describe('Button Component', () => {
  test('UC-FB1: Rendu du bouton avec texte', () => {
    render(<Button>Click Me</Button>);
    
    const button = screen.getByRole('button', { name: /click me/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent('Click Me');
  });

  test('UC-FB2: Gestion du clic', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click Me</Button>);
    
    const button = screen.getByRole('button', { name: /click me/i });
    fireEvent.click(button);
    
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  test('UC-FB3: État désactivé', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick} disabled>Click Me</Button>);
    
    const button = screen.getByRole('button', { name: /click me/i });
    expect(button).toBeDisabled();
    
    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  test('UC-FB4: Variantes de style - primary', () => {
    const { container } = render(<Button variant="primary">Primary</Button>);
    const button = container.querySelector('button');

    expect(button).toHaveClass('bg-cite-green');
  });

  test('Variante secondary', () => {
    const { container } = render(<Button variant="secondary">Secondary</Button>);
    const button = container.querySelector('button');

    expect(button).toHaveClass('bg-gray-100');
  });

  test('Variante danger', () => {
    const { container } = render(<Button variant="danger">Danger</Button>);
    const button = container.querySelector('button');

    expect(button).toHaveClass('bg-red-600');
  });

  test('Type submit', () => {
    render(<Button type="submit">Submit</Button>);
    const button = screen.getByRole('button', { name: /submit/i });
    
    expect(button).toHaveAttribute('type', 'submit');
  });

  test('Classe CSS personnalisée', () => {
    const { container } = render(<Button className="custom-class">Custom</Button>);
    const button = container.querySelector('button');
    
    expect(button).toHaveClass('custom-class');
  });
});
