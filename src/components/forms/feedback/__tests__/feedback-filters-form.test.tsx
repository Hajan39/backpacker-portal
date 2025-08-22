import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import FeedbackFiltersForm from '../feedback-filters-form';

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

// Mock useAppForm
vi.mock('../../form-context', () => ({
  useAppForm: ({ onSubmit,  defaultValues }: any) => ({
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
      TagsInput: ({ name, label, ...props }: any) => (
        <div>
          <label htmlFor={name}>{label}</label>
          <input type="text" id={name} name={name} {...props} />
        </div>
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

describe('FeedbackFiltersForm', () => {
  const mockOnSubmit = vi.fn();
  const mockOnReset = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all filter fields', () => {
    render(<FeedbackFiltersForm onSubmit={mockOnSubmit} onReset={mockOnReset} />);

    expect(screen.getByText('Type')).toBeInTheDocument();
    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByText('Priority')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('calls onSubmit when form is submitted', () => {
    render(<FeedbackFiltersForm onSubmit={mockOnSubmit} onReset={mockOnReset} />);

    const submitButton = screen.getByText('Apply');
    fireEvent.click(submitButton);

    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('calls onReset when reset button is clicked', () => {
    render(<FeedbackFiltersForm onSubmit={mockOnSubmit} onReset={mockOnReset} />);

    const resetButton = screen.getByText('Clear Filters');
    fireEvent.click(resetButton);

    expect(mockOnReset).toHaveBeenCalled();
  });

  it('does not render reset button when onReset is not provided', () => {
    render(<FeedbackFiltersForm onSubmit={mockOnSubmit} />);

    expect(screen.queryByText('Clear Filters')).not.toBeInTheDocument();
  });
});
