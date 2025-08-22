import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import VehicleListingForm from '../vehicle-listing-form';

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

// Mock useAppForm
vi.mock('../../form-context', () => ({
  useAppForm: ({ onSubmit, defaultValues }: any) => ({
    AppField: ({ children }: any) => children({
      TextField: ({ name, label, placeholder, type, min, required, ...props }: any) => (
        <div>
          <label htmlFor={name}>{label}</label>
          <input 
            id={name} 
            name={name} 
            placeholder={placeholder} 
            type={type}
            min={min}
            required={required}
            {...props} 
          />
        </div>
      ),
      Select: ({ name, label, options, required, ...props }: any) => (
        <div>
          <label htmlFor={name}>{label}</label>
          <select id={name} name={name} required={required} {...props}>
            {options?.map((option: any) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      ),
      Textarea: ({ name, label, ...props }: any) => (
        <div>
          <label htmlFor={name}>{label}</label>
          <textarea id={name} name={name} {...props} />
        </div>
      ),
      Checkbox: ({ name, label, ...props }: any) => (
        <div>
          <label htmlFor={name}>
            <input type="checkbox" id={name} name={name} {...props} />
            {label}
          </label>
        </div>
      ),
      Button: ({ children, ...props }: any) => (
        <button type="button" {...props}>{children}</button>
      ),
      ImagesUpload: ({ name, label, ...props }: any) => (
        <div>
          <label htmlFor={name}>{label}</label>
          <input type="file" id={name} name={name} {...props} />
        </div>
      ),
      TagsInput: ({ name, label, ...props }: any) => (
        <div>
          <label htmlFor={name}>{label}</label>
          <input type="text" id={name} name={name} {...props} />
        </div>
      ),
    }),
    SubmitButton: ({ children, loading, ...props }: any) => (
      <button type="submit" disabled={loading} {...props}>
        {loading ? 'Loading...' : children}
      </button>
    ),
    CancelButton: ({ children, onClick, ...props }: any) => (
      <button type="button" onClick={onClick} {...props}>{children}</button>
    ),
    handleSubmit: vi.fn(() => {
      if (onSubmit) {
        onSubmit({ value: defaultValues || { price: 0, currency: 'EUR' } });
      }
    }),
    state: {
      values: defaultValues || { price: 0, currency: 'EUR' },
    },
  }),
}));

describe('VehicleListingForm', () => {
  const mockOnSubmit = vi.fn();
  const mockOnCancel = vi.fn();

  const defaultProps = {
    onSubmit: mockOnSubmit,
  };

  it('renders form with price and currency fields', () => {
    render(<VehicleListingForm {...defaultProps} />);

    expect(screen.getByLabelText('Price')).toBeInTheDocument();
    expect(screen.getByLabelText('Currency (ISO)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('renders with initial data', () => {
    const initialData = { price: 5000, currency: 'USD' };
    render(<VehicleListingForm {...defaultProps} initialData={initialData} />);

    // The form should render with the fields
    expect(screen.getByLabelText('Price')).toBeInTheDocument();
    expect(screen.getByLabelText('Currency (ISO)')).toBeInTheDocument();
  });

  it('renders with custom submit label', () => {
    render(
      <VehicleListingForm {...defaultProps} submitLabel="Create Listing" />
    );

    expect(screen.getByRole('button', { name: 'Create Listing' })).toBeInTheDocument();
  });

  it('shows cancel button when onCancel is provided', () => {
    render(<VehicleListingForm {...defaultProps} onCancel={mockOnCancel} />);

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('does not show cancel button when onCancel is not provided', () => {
    render(<VehicleListingForm {...defaultProps} />);

    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
  });

  it('disables submit button when loading', () => {
    render(<VehicleListingForm {...defaultProps} loading={true} />);

    const submitButton = screen.getByRole('button', { name: 'Loading...' });
    expect(submitButton).toBeDisabled();
  });

  it('shows loading text when loading', () => {
    render(<VehicleListingForm {...defaultProps} loading={true} />);

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders currency options correctly', () => {
    render(<VehicleListingForm {...defaultProps} />);

    const currencySelect = screen.getByLabelText('Currency (ISO)');
    expect(currencySelect).toBeInTheDocument();
  });

  it('applies correct grid layout classes', () => {
    const { container } = render(<VehicleListingForm {...defaultProps} />);

    const fieldsContainer = container.querySelector('.grid');
    
    expect(fieldsContainer).toHaveClass('grid-cols-1', 'md:grid-cols-2');
  });

  it('applies correct spacing classes', () => {
    const { container } = render(<VehicleListingForm {...defaultProps} />);

    const form = container.querySelector('form');
    expect(form).toHaveClass('space-y-4');
  });

  it('renders price input with correct attributes', () => {
    render(<VehicleListingForm {...defaultProps} />);

    const priceInput = screen.getByLabelText('Price');
    expect(priceInput).toHaveAttribute('type', 'number');
    expect(priceInput).toHaveAttribute('min', '0');
    expect(priceInput).toHaveAttribute('required');
  });

  it('renders currency select with correct attributes', () => {
    render(<VehicleListingForm {...defaultProps} />);

    const currencySelect = screen.getByLabelText('Currency (ISO)');
    expect(currencySelect).toHaveAttribute('required');
  });

  it('renders with default values when no initial data provided', () => {
    render(<VehicleListingForm {...defaultProps} />);

    // Check that the form renders with the expected fields
    expect(screen.getByLabelText('Price')).toBeInTheDocument();
    expect(screen.getByLabelText('Currency (ISO)')).toBeInTheDocument();
  });

  it('applies button variant classes correctly', () => {
    render(<VehicleListingForm {...defaultProps} onCancel={mockOnCancel} />);

    const cancelButton = screen.getByRole('button', { name: 'Cancel' });
    const submitButton = screen.getByRole('button', { name: 'Save' });

    // Check that buttons exist and have different types
    expect(cancelButton).toBeInTheDocument();
    expect(submitButton).toBeInTheDocument();
    expect(cancelButton).toHaveAttribute('type', 'button');
    expect(submitButton).toHaveAttribute('type', 'submit');
  });

  it('renders form fields in correct order', () => {
    const { container } = render(<VehicleListingForm {...defaultProps} />);

    const fields = container.querySelectorAll('input, select');
    
    expect(fields[0]).toHaveAttribute('type', 'number'); // Price input
    expect(fields[1]).toHaveAttribute('required'); // Currency select
  });

  it('applies responsive design classes', () => {
    const { container } = render(<VehicleListingForm {...defaultProps} />);

    const fieldsContainer = container.querySelector('.grid');
    expect(fieldsContainer).toHaveClass('gap-4');
  });

  it('has proper form structure', () => {
    const { container } = render(<VehicleListingForm {...defaultProps} />);

    const form = container.querySelector('form');
    expect(form).toBeInTheDocument();
    expect(form?.tagName).toBe('FORM');
  });

  it('renders submit button with correct type', () => {
    render(<VehicleListingForm {...defaultProps} />);

    const submitButton = screen.getByRole('button', { name: 'Save' });
    expect(submitButton).toHaveAttribute('type', 'submit');
  });

  it('renders cancel button with correct type when provided', () => {
    render(<VehicleListingForm {...defaultProps} onCancel={mockOnCancel} />);

    const cancelButton = screen.getByRole('button', { name: 'Cancel' });
    expect(cancelButton).toHaveAttribute('type', 'button');
  });
});
