import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import LoginForm from '../login-form';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue: string) => {
      // Map specific keys to their expected values
      const translations: Record<string, string> = {
        'auth.signIn': 'Sign In',
        'auth.email': 'Email',
        'auth.password': 'Password',
        'auth.emailPlaceholder': 'Enter your email',
        'auth.passwordPlaceholder': 'Enter your password',
        'auth.forgotPassword': 'Forgot your password?',
        'auth.orWithEmail': 'or with e-mail',
        'auth.signInWithGoogle': 'Sign in with Google',
        'auth.noAccount': "Don't have an account?",
        'auth.signUp': 'Sign up',
      };
      return translations[key] || defaultValue;
    },
  }),
}));

// Mock useAuth hook
vi.mock('@contexts/auth/auth-context', () => ({
  useAuth: () => ({
    signIn: vi.fn(),
    signInWithGoogle: vi.fn(),
  }),
}));

// Mock useAuthThrottling hook
vi.mock('@hooks/use-auth-throttling', () => ({
  useAuthThrottling: () => ({
    canAttempt: () => true,
    recordAttempt: vi.fn(),
    isBlocked: false,
    remainingAttempts: 10,
    formatTimeRemaining: () => '5 minutes',
  }),
}));

describe('LoginForm', () => {
  const mockOnToggleMode = vi.fn();
  const mockOnSuccess = vi.fn();
  const mockOnForgotPassword = vi.fn();

  const defaultProps = {
    onToggleMode: mockOnToggleMode,
    onSuccess: mockOnSuccess,
    onForgotPassword: mockOnForgotPassword,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders login form structure', () => {
    const { container } = render(<LoginForm {...defaultProps} />);

    const form = container.querySelector('form');
    expect(form).toBeInTheDocument();
    expect(form?.tagName).toBe('FORM');
  });

  it('renders form title', () => {
    render(<LoginForm {...defaultProps} />);

    expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
  });

  it('renders email and password fields', () => {
    render(<LoginForm {...defaultProps} />);

    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<LoginForm {...defaultProps} />);

    const submitButton = screen.getByRole('button', { name: 'Sign In' });
    expect(submitButton).toBeInTheDocument();
    expect(submitButton).toHaveAttribute('type', 'submit');
  });

  it('renders Google sign in button', () => {
    render(<LoginForm {...defaultProps} />);

    const googleButton = screen.getByRole('button', { name: 'Sign in with Google' });
    expect(googleButton).toBeInTheDocument();
    // The sign of Google in its own colours, not the one of the browser Chrome.
    const colours = [...googleButton.querySelectorAll('path')].map((path) =>
      path.getAttribute('fill')
    );
    expect(colours).toEqual(['#4285F4', '#34A853', '#FBBC05', '#EA4335']);
  });

  it('renders forgot password link', () => {
    render(<LoginForm {...defaultProps} />);

    const forgotPasswordLink = screen.getByRole('button', { name: 'Forgot your password?' });
    expect(forgotPasswordLink).toBeInTheDocument();
  });

  it('renders sign up link', () => {
    render(<LoginForm {...defaultProps} />);

    const signUpLink = screen.getByRole('button', { name: "Don't have an account? Sign up" });
    expect(signUpLink).toBeInTheDocument();
  });

  it('calls onToggleMode when sign up link is clicked', () => {
    render(<LoginForm {...defaultProps} />);

    const signUpLink = screen.getByRole('button', { name: "Don't have an account? Sign up" });
    fireEvent.click(signUpLink);

    expect(mockOnToggleMode).toHaveBeenCalledTimes(1);
  });

  it('calls onForgotPassword when forgot password link is clicked', () => {
    render(<LoginForm {...defaultProps} />);

    const forgotPasswordLink = screen.getByRole('button', { name: 'Forgot your password?' });
    fireEvent.click(forgotPasswordLink);

    expect(mockOnForgotPassword).toHaveBeenCalledTimes(1);
  });

  it('applies correct CSS classes', () => {
    const { container } = render(<LoginForm {...defaultProps} />);

    const form = container.querySelector('form');
    expect(form).toHaveClass('space-y-4');

    const wrapper = container.querySelector('.w-full.max-w-md.space-y-6');
    expect(wrapper).toBeInTheDocument();
  });

  it('renders form fields with correct attributes', () => {
    render(<LoginForm {...defaultProps} />);

    const emailField = screen.getByLabelText('Email');
    const passwordField = screen.getByLabelText('Password');

    expect(emailField).toHaveAttribute('type', 'email');
    expect(emailField).toHaveAttribute('required');
    expect(passwordField).toHaveAttribute('type', 'password');
    expect(passwordField).toHaveAttribute('required');
  });

  it('sets autocomplete hints', () => {
    render(<LoginForm {...defaultProps} />);

    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'current-password');
  });
});
