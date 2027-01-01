import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import TravelBasicsForm from '../travel-basics-form';

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback: string) => fallback,
  }),
}));

// Mock useAppForm
vi.mock('../../form-context', () => ({
  useAppForm: ({ onSubmit, defaultValues }: any) => ({
    AppField: ({ children }: any) => children({
      TextField: ({ name, label, placeholder, ...props }: any) => (
        <div>
          <label htmlFor={name}>{label}</label>
          <input id={name} name={name} placeholder={placeholder} {...props} />
        </div>
      ),
      Select: ({ name, label, children, ...props }: any) => (
        <div>
          <label htmlFor={name}>{label}</label>
          <select id={name} name={name} {...props}>
            {children}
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
      Choice: ({ name, label, options }: any) => (
        <fieldset>
          <legend>{label}</legend>
          {options.map((option: any) => (
            <label key={option.value}>
              <input name={name} type="radio" value={option.value} />
              {option.label}
            </label>
          ))}
        </fieldset>
      ),
    }),
    SubmitButton: ({ children, ...props }: any) => (
      <button type="submit" {...props}>{children}</button>
    ),
    CancelButton: ({ children, onClick, ...props }: any) => (
      <button type="button" onClick={onClick} {...props}>{children}</button>
    ),
    handleSubmit: vi.fn(() => {
      if (onSubmit) {
        onSubmit({ value: defaultValues || {} });
      }
    }),
    state: {
      values: defaultValues || {},
    },
  }),
}));

describe('TravelBasicsForm', () => {
  const mockOnSubmit = vi.fn();
  const mockOnCancel = vi.fn();

  it('renders travel basics form structure', () => {
    render(<TravelBasicsForm onSubmit={mockOnSubmit} />);
    
    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('Notes')).toBeInTheDocument();
    expect(screen.getByText('Visibility')).toBeInTheDocument();
  });

  it('renders form title field', () => {
    render(<TravelBasicsForm onSubmit={mockOnSubmit} />);
    
    expect(screen.getByText('Title')).toBeInTheDocument();
  });

  it('renders notes field', () => {
    render(<TravelBasicsForm onSubmit={mockOnSubmit} />);
    
    expect(screen.getByText('Notes')).toBeInTheDocument();
  });

  it('renders visibility field', () => {
    render(<TravelBasicsForm onSubmit={mockOnSubmit} />);
    
    expect(screen.getByText('Visibility')).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<TravelBasicsForm onSubmit={mockOnSubmit} />);
    
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('renders cancel button when onCancel is provided', () => {
    render(<TravelBasicsForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);
    
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('does not render cancel button when onCancel is not provided', () => {
    render(<TravelBasicsForm onSubmit={mockOnSubmit} />);
    
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    const { container } = render(<TravelBasicsForm onSubmit={mockOnSubmit} />);
    
    const form = container.querySelector('form');
    expect(form).toHaveClass('space-y-4');
    
    const buttonContainer = container.querySelector('.flex');
    expect(buttonContainer).toHaveClass('justify-end', 'gap-3');
  });
});
