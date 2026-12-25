import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import EmailVerificationBanner from '../email-verification-banner';

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue: string) => {
      const translations: Record<string, string> = {
        'auth.verifyEmailTitle': 'Verify Your Email',
        'auth.verifyEmailDescription': 'Please verify your email address to continue',
        'auth.resendVerificationEmail': 'Resend Email',
        'auth.refreshStatus': 'Refresh',
        'auth.verificationEmailSent': 'Verification email sent',
        'auth.verificationEmailError': 'Failed to send email',
      };
      return translations[key] || defaultValue;
    },
  }),
}));

// Mock useAuth hook
const mockCurrentUser = {
  email_confirmed_at: null as string | null,
  reload: vi.fn(),
};

vi.mock('@contexts/auth/auth-context', () => ({
  useAuth: () => ({
    currentUser: mockCurrentUser,
  }),
}));

// Mock auth service
vi.mock('../../../services/auth/auth-service', () => ({
  authService: {
    sendEmailVerification: vi.fn(),
  },
}));

describe('EmailVerificationBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCurrentUser.email_confirmed_at = null;
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it('renders email verification banner', () => {
    render(<EmailVerificationBanner />);

    expect(screen.getByText('Verify Your Email')).toBeInTheDocument();
    expect(screen.getByText('Please verify your email address to continue')).toBeInTheDocument();
  });

  it('renders resend and refresh buttons', () => {
    render(<EmailVerificationBanner />);

    expect(screen.getByRole('button', { name: 'Resend Email' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeInTheDocument();
  });

  it('does not render when user email is verified', () => {
    mockCurrentUser.email_confirmed_at = new Date().toISOString();

    const { container } = render(<EmailVerificationBanner />);
    expect(container.firstChild).toBeNull();
  });

  it('applies custom className', () => {
    const { container } = render(<EmailVerificationBanner className="custom-class" />);

    const banner = container.firstChild;
    expect(banner).toHaveClass('custom-class');
  });

  it('applies correct styling classes', () => {
    const { container } = render(<EmailVerificationBanner />);

    const banner = container.firstChild;
    expect(banner).toHaveClass('rounded-lg', 'border', 'border-warning-line', 'bg-warning-soft', 'p-4');
  });

  it('renders warning icon', () => {
    render(<EmailVerificationBanner />);

    const icon = screen.getByTitle('Warning Icon');
    expect(icon).toBeInTheDocument();
  });

  it('renders buttons with correct attributes', () => {
    render(<EmailVerificationBanner />);

    const resendButton = screen.getByRole('button', { name: 'Resend Email' });
    const refreshButton = screen.getByRole('button', { name: 'Refresh' });

    // Buttons should be clickable
    expect(resendButton).toBeInTheDocument();
    expect(refreshButton).toBeInTheDocument();
  });

  it('renders buttons with small size styling', () => {
    render(<EmailVerificationBanner />);

    const resendButton = screen.getByRole('button', { name: 'Resend Email' });
    const refreshButton = screen.getByRole('button', { name: 'Refresh' });

    expect(resendButton).toHaveClass('h-8', 'px-3', 'py-1', 'text-xs');
    expect(refreshButton).toHaveClass('h-8', 'px-3', 'py-1', 'text-xs');
  });

  it('can click buttons without errors', async () => {
    render(<EmailVerificationBanner />);

    const resendButton = screen.getByRole('button', { name: 'Resend Email' });
    const refreshButton = screen.getByRole('button', { name: 'Refresh' });

    // Click buttons
    fireEvent.click(resendButton);
    fireEvent.click(refreshButton);

    // Wait for any async operations to complete
    await waitFor(() => {
      expect(resendButton).toBeInTheDocument();
      expect(refreshButton).toBeInTheDocument();
    });
  });
});
