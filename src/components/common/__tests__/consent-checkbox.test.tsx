import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ConsentCheckbox from '../consent-checkbox';

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

describe('ConsentCheckbox', () => {
  const defaultProps = {
    id: 'test-checkbox',
    title: 'Test Title',
    description: 'Test description',
    checked: false,
    onChange: vi.fn(),
  };

  it('renders checkbox with title and description', () => {
    render(<ConsentCheckbox {...defaultProps} />);

    expect(screen.getByText('Test Title')).toBeInTheDocument();
    expect(screen.getByText('Test description')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });

  it('renders icon when provided', () => {
    const icon = <span data-testid="test-icon">Icon</span>;
    render(<ConsentCheckbox {...defaultProps} icon={icon} />);

    expect(screen.getByTestId('test-icon')).toBeInTheDocument();
  });

  it('applies custom icon color', () => {
    const icon = <span data-testid="test-icon">Icon</span>;
    render(
      <ConsentCheckbox
        {...defaultProps}
        icon={icon}
        iconColor="text-red-500"
      />
    );

    const iconContainer = screen.getByTestId('test-icon').parentElement;
    expect(iconContainer).toHaveClass('text-red-500');
  });

  it('shows checked state correctly', () => {
    render(<ConsentCheckbox {...defaultProps} checked={true} />);

    const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
  });

  it('calls onChange when clicked', () => {
    const mockOnChange = vi.fn();
    render(<ConsentCheckbox {...defaultProps} onChange={mockOnChange} />);

    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);

    expect(mockOnChange).toHaveBeenCalledWith(true);
  });

  it('shows error state when hasError is true', () => {
    render(
      <ConsentCheckbox
        {...defaultProps}
        hasError={true}
        errorMessage="Error message"
      />
    );

    expect(screen.getByText('Error message')).toBeInTheDocument();
  });

  it('applies error styling when hasError is true', () => {
    const { container } = render(
      <ConsentCheckbox {...defaultProps} hasError={true} />
    );

    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass('border-danger-200', 'bg-danger-50');
  });

  it('disables checkbox when disabled prop is true', () => {
    render(<ConsentCheckbox {...defaultProps} disabled={true} />);

    const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
    expect(checkbox.disabled).toBe(true);
  });

  it('applies custom className', () => {
    const { container } = render(
      <ConsentCheckbox {...defaultProps} className="custom-class" />
    );

    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass('custom-class');
  });

  it('has correct accessibility attributes', () => {
    render(<ConsentCheckbox {...defaultProps} />);

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toHaveAttribute('id', 'test-checkbox');
  });
});
