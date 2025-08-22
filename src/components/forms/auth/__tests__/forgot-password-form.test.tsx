import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import ForgotPasswordForm from '../forgot-password-form';

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue: string) => {
      const translations: Record<string, string> = {
        'auth.forgotPassword': 'Forgot Password',
        'auth.forgotPasswordDescription': 'Enter your email to reset your password',
        'auth.email': 'Email',
        'auth.emailPlaceholder': 'Enter your email',
        'auth.sendResetEmail': 'Send Reset Email',
        'auth.backToLogin': 'Back to Login',
        'auth.passwordResetEmailSent': 'Reset Email Sent',
        'auth.passwordResetEmailDescription': 'Check your email for reset instructions',
        'auth.passwordResetError': 'Failed to send reset email',
      };
      return translations[key] || defaultValue;
    },
  }),
}));

// Mock authService
vi.mock('@services/auth/auth-service', () => ({
  authService: {
    sendPasswordResetEmail: vi.fn(),
  },
}));

describe('ForgotPasswordForm', () => {
  const mockOnBackToLogin = vi.fn();
  const mockOnSuccess = vi.fn();

  const defaultProps = {
    onBackToLogin: mockOnBackToLogin,
    onSuccess: mockOnSuccess,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders forgot password form structure', () => {
    const { container } = render(<ForgotPasswordForm {...defaultProps} />);

    const form = container.querySelector('form');
    expect(form).toBeInTheDocument();
    expect(form?.tagName).toBe('FORM');
  });

  it('renders form title and description', () => {
    render(<ForgotPasswordForm {...defaultProps} />);

    expect(screen.getByRole('heading', { name: 'Forgot Password' })).toBeInTheDocument();
    expect(screen.getByText('Enter your email to reset your password')).toBeInTheDocument();
  });

  it('renders email field', () => {
    render(<ForgotPasswordForm {...defaultProps} />);

    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<ForgotPasswordForm {...defaultProps} />);

    const submitButton = screen.getByRole('button', { name: 'Send Reset Email' });
    expect(submitButton).toBeInTheDocument();
    expect(submitButton).toHaveAttribute('type', 'submit');
  });

  it('renders back to login link', () => {
    render(<ForgotPasswordForm {...defaultProps} />);

    const backLink = screen.getByRole('button', { name: 'Back to Login' });
    expect(backLink).toBeInTheDocument();
  });

  it('calls onBackToLogin when back link is clicked', () => {
    render(<ForgotPasswordForm {...defaultProps} />);

    const backLink = screen.getByRole('button', { name: 'Back to Login' });
    fireEvent.click(backLink);

    expect(mockOnBackToLogin).toHaveBeenCalledTimes(1);
  });

  it('applies correct CSS classes', () => {
    const { container } = render(<ForgotPasswordForm {...defaultProps} />);

    const form = container.querySelector('form');
    expect(form).toHaveClass('space-y-4');

    const wrapper = container.querySelector('.w-full.max-w-md.space-y-6');
    expect(wrapper).toBeInTheDocument();
  });

  it('renders email field with correct attributes', () => {
    render(<ForgotPasswordForm {...defaultProps} />);

    const emailField = screen.getByLabelText('Email');
    expect(emailField).toHaveAttribute('type', 'email');
    expect(emailField).toHaveAttribute('required');
    expect(emailField).toHaveAttribute('placeholder', 'Enter your email');
  });

  it('renders proper placeholder', () => {
    render(<ForgotPasswordForm {...defaultProps} />);

    expect(screen.getByPlaceholderText('Enter your email')).toBeInTheDocument();
  });
});
