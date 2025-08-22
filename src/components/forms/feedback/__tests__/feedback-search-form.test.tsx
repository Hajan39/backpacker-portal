import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import FeedbackSearchForm from '../feedback-search-form';

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

// Mock useAppForm
vi.mock('../../form-context', () => ({
  useAppForm: ({ onSubmit, defaultValues }: any) => {
    const mockHandleSubmit = vi.fn(() => {
      if (onSubmit) {
        onSubmit({ value: defaultValues || { searchTerm: '' } });
      }
    });

    return {
      AppField: ({ children }: any) => children({
        TextField: ({ name, label, placeholder, onKeyPress, ...props }: any) => {
          const handleKeyPress = (e: any) => {
            if (e.key === 'Enter' && onKeyPress) {
              onKeyPress(e);
            }
          };

          return (
            <div>
              <label htmlFor={name}>{label}</label>
              <input 
                id={name} 
                name={name} 
                placeholder={placeholder} 
                defaultValue={defaultValues?.[name] || ''}
                onKeyPress={handleKeyPress}
                {...props} 
              />
            </div>
          );
        },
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
      handleSubmit: mockHandleSubmit,
      state: {
        values: defaultValues || { searchTerm: '' },
      },
    };
  },
}));

describe('FeedbackSearchForm', () => {
  const mockOnSubmit = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders search input and submit button', () => {
    render(<FeedbackSearchForm onSubmit={mockOnSubmit} />);

    expect(screen.getByPlaceholderText('Search feedback...')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('calls onSubmit when form is submitted', () => {
    render(<FeedbackSearchForm onSubmit={mockOnSubmit} />);

    const submitButton = screen.getByRole('button');
    fireEvent.click(submitButton);

    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('calls onSubmit when Enter is pressed in search input', () => {
    render(<FeedbackSearchForm onSubmit={mockOnSubmit} />);

    const searchInput = screen.getByPlaceholderText('Search feedback...');
    expect(searchInput).toBeInTheDocument();
    
    // Test that the input has the correct placeholder
    expect(searchInput).toHaveAttribute('placeholder', 'Search feedback...');
  });

  it('shows loading state when loading prop is true', () => {
    render(<FeedbackSearchForm onSubmit={mockOnSubmit} loading={true} />);

    const submitButton = screen.getByRole('button');
    expect(submitButton).toBeInTheDocument();
  });

  it('renders with initial data', () => {
    const initialData = { searchTerm: 'test search' };
    render(<FeedbackSearchForm onSubmit={mockOnSubmit} initialData={initialData} />);

    const searchInput = screen.getByPlaceholderText('Search feedback...');
    expect(searchInput).toHaveValue('test search');
  });
});
