import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import RegisterForm from '../register-form';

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
        'auth.signUp': 'Sign Up',
        'auth.signUpDescription': 'Create your account',
        'auth.email': 'Email',
        'auth.password': 'Password',
        'auth.confirmPassword': 'Confirm Password',
        'auth.emailPlaceholder': 'Enter your email',
        'auth.passwordPlaceholder': 'Enter your password',
        'auth.confirmPasswordPlaceholder': 'Confirm your password',
        'auth.orContinueWith': 'Or continue with',
        'auth.signInWithGoogle': 'Sign in with Google',
        'auth.alreadyHaveAccount': 'Already have an account?',
        'auth.signIn': 'Sign in',
      };
      return translations[key] || defaultValue;
    },
  }),
}));

// Mock useAuth hook
const signUp = vi.hoisted(() => vi.fn());
vi.mock('@contexts/auth/auth-context', () => ({
  useAuth: () => ({
    signUp,
    signInWithGoogle: vi.fn(),
  }),
}));

describe('RegisterForm', () => {
  const mockOnToggleMode = vi.fn();
  const mockOnSuccess = vi.fn();

  const defaultProps = {
    onToggleMode: mockOnToggleMode,
    onSuccess: mockOnSuccess,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const register = (password: string, again: string) => {
    render(<RegisterForm {...defaultProps} />);
    for (const [label, value] of [
      ['Email', 'ann@example.test'],
      ['Password', password],
      ['Confirm Password', again],
    ]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }));
  };

  it('signs up only with a strong password written twice', async () => {
    register('Strong-pass-1', 'Strong-pass-2');
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(signUp).not.toHaveBeenCalled();
  });

  it('does not promise an e-mail when the sign-up was refused', async () => {
    signUp.mockResolvedValue({ error: { code: 'user_already_exists' } });
    register('Strong-pass-1', 'Strong-pass-1');
    expect(
      await screen.findByText('An account with this email already exists.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('asks to look into the mailbox after signing up', async () => {
    signUp.mockResolvedValue({ error: null });
    register('Strong-pass-1', 'Strong-pass-1');
    await waitFor(() =>
      expect(screen.queryByLabelText('Confirm Password')).not.toBeInTheDocument()
    );
    expect(signUp).toHaveBeenCalledWith('ann@example.test', 'Strong-pass-1');
  });

  it('renders register form structure', () => {
    const { container } = render(<RegisterForm {...defaultProps} />);

    const form = container.querySelector('form');
    expect(form).toBeInTheDocument();
    expect(form?.tagName).toBe('FORM');
  });

  it('renders form title and description', () => {
    render(<RegisterForm {...defaultProps} />);

    expect(screen.getByRole('heading', { name: 'Sign Up' })).toBeInTheDocument();
    expect(screen.getByText('Create your account')).toBeInTheDocument();
  });

  it('renders email, password and confirm password fields', () => {
    render(<RegisterForm {...defaultProps} />);

    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<RegisterForm {...defaultProps} />);

    const submitButton = screen.getByRole('button', { name: 'Sign Up' });
    expect(submitButton).toBeInTheDocument();
    expect(submitButton).toHaveAttribute('type', 'submit');
  });

  it('renders Google sign in button', () => {
    render(<RegisterForm {...defaultProps} />);

    const googleButton = screen.getByRole('button', { name: 'Sign in with Google' });
    expect(googleButton).toBeInTheDocument();
  });

  it('renders sign in link', () => {
    render(<RegisterForm {...defaultProps} />);

    const signInLink = screen.getByRole('button', { name: 'Already have an account? Sign in' });
    expect(signInLink).toBeInTheDocument();
  });

  it('calls onToggleMode when sign in link is clicked', () => {
    render(<RegisterForm {...defaultProps} />);

    const signInLink = screen.getByRole('button', { name: 'Already have an account? Sign in' });
    fireEvent.click(signInLink);

    expect(mockOnToggleMode).toHaveBeenCalledTimes(1);
  });

  it('applies correct CSS classes', () => {
    const { container } = render(<RegisterForm {...defaultProps} />);

    const form = container.querySelector('form');
    expect(form).toHaveClass('space-y-4');

    const wrapper = container.querySelector('.w-full.max-w-md.space-y-6');
    expect(wrapper).toBeInTheDocument();
  });

  it('renders form fields with correct attributes', () => {
    render(<RegisterForm {...defaultProps} />);

    const emailField = screen.getByLabelText('Email');
    const passwordField = screen.getByLabelText('Password');
    const confirmPasswordField = screen.getByLabelText('Confirm Password');

    expect(emailField).toHaveAttribute('type', 'email');
    expect(emailField).toHaveAttribute('required');
    expect(passwordField).toHaveAttribute('type', 'password');
    expect(passwordField).toHaveAttribute('required');
    expect(confirmPasswordField).toHaveAttribute('type', 'password');
    expect(confirmPasswordField).toHaveAttribute('required');
  });

  it('renders proper placeholders', () => {
    render(<RegisterForm {...defaultProps} />);

    expect(screen.getByPlaceholderText('Enter your email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your password')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Confirm your password')).toBeInTheDocument();
  });

  it('sets autocomplete hints', () => {
    render(<RegisterForm {...defaultProps} />);

    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByLabelText('Confirm Password')).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByLabelText('Password')).toHaveAttribute('minlength', '8');
  });
});
