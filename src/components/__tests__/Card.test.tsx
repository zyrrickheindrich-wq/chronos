import { render, screen } from '@testing-library/react';
import { Card } from '../Card';

describe('Card Component', () => {
  test('Rendu du card avec contenu', () => {
    render(<Card>Test Content</Card>);
    
    const content = screen.getByText(/test content/i);
    expect(content).toBeInTheDocument();
  });

  test('Card avec enfants multiples', () => {
    render(
      <Card>
        <p>First paragraph</p>
        <p>Second paragraph</p>
      </Card>
    );
    
    expect(screen.getByText(/first paragraph/i)).toBeInTheDocument();
    expect(screen.getByText(/second paragraph/i)).toBeInTheDocument();
  });

  test('Classe CSS personnalisée', () => {
    const { container } = render(
      <Card className="custom-card">
        Content
      </Card>
    );
    
    const card = container.firstChild;
    expect(card).toHaveClass('custom-card');
  });

  test('Card avec hover activé par défaut', () => {
    const { container } = render(<Card>Content</Card>);
    const card = container.firstChild;
    
    expect(card).toHaveClass('bg-white');
    expect(card).toHaveClass('rounded-lg');
  });

  test('Card sans hover', () => {
    const { container } = render(<Card hover={false}>Content</Card>);
    const card = container.firstChild;
    
    expect(card).toBeInTheDocument();
  });
});
