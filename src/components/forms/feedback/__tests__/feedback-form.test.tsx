import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import FeedbackForm from '../feedback-form';

// Mock dependencies
vi.mock('@contexts/auth/auth-context', () => ({
  useAuth: () => ({
    currentUser: { id: 'test-id', email: 'test@example.com', user_metadata: { full_name: 'Test User' } },
  }),
}));

vi.mock('@contexts/toast/toast-context', () => ({
  useToast: () => ({
    showSuccess: vi.fn(),
    showError: vi.fn(),
  }),
}));

vi.mock('@services/feedback/feedback-service', () => ({
  feedbackService: {
    submitFeedback: vi.fn(),
  },
}));

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
}));

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback: string) => fallback,
  }),
}));

// Mock useAppForm
vi.mock('../../form-context', () => ({
  useAppForm: () => ({
    AppField: ({ name, children }: any) => {
      const objevaluated: { [key: string]: string | string[] } = {
        type: 'feature',
        category: 'ui-ux',
        priority: 'medium',
        title: '',
        description: '',
        tags: [],
      };
      const fieldValue: string | string[] | undefined = objevaluated[name] || '';

      return children({
        state: { value: fieldValue },
        handleChange: vi.fn(),
        TextField: ({ name, label, ...props }: any) => (
          <div>
            <label htmlFor={name}>{label}</label>
            <input id={name} name={name} {...props} />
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
          <button {...props}>{children}</button>
        ),
        TagsInput: ({ name, label, ...props }: any) => (
          <div>
            <label htmlFor={name}>{label}</label>
            <input type="text" id={name} name={name} {...props} />
          </div>
        ),
      });
    },
    Button: ({ children, ...props }: any) => (
      <button {...props}>{children}</button>
    ),
    SubmitButton: ({ children, ...props }: any) => (
      <button type="submit" {...props}>{children}</button>
    ),
    CancelButton: ({ children, onClick, ...props }: any) => (
      <button type="button" onClick={onClick} {...props}>{children}</button>
    ),
    setFieldValue: vi.fn(),
    handleSubmit: vi.fn(),
    state: {
      values: {
        type: 'feature',
        category: 'ui-ux',
        priority: 'medium',
        title: '',
        description: '',
        tags: [],
      },
    },
  }),
}));

describe('FeedbackForm', () => {
  it('renders feedback form structure', () => {
    render(<FeedbackForm />);

    expect(screen.getByRole('heading', { name: 'Submit Feedback' })).toBeInTheDocument();
    expect(screen.getByText('Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions.')).toBeInTheDocument();
  });

  it('renders form title', () => {
    render(<FeedbackForm />);

    expect(screen.getByRole('heading', { name: 'Submit Feedback' })).toBeInTheDocument();
  });

  it('renders all form field components', () => {
    render(<FeedbackForm />);

    // Check that all field components are rendered
    expect(screen.getByText('Feedback Type')).toBeInTheDocument();
    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByText('Priority')).toBeInTheDocument();
    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(screen.getByText('Tags')).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<FeedbackForm />);

    expect(screen.getByRole('button', { name: 'Submit Feedback' })).toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    const { container } = render(<FeedbackForm />);

    const form = container.querySelector('form');
    expect(form).toHaveClass('space-y-6');

    const header = container.querySelector('h2');
    expect(header).toHaveClass('font-bold', 'text-2xl', 'text-gray-900');
  });
});
