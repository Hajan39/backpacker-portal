import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CreateJobForm from '../create-job-form';

// Mock dependencies
vi.mock('@contexts/auth/auth-context', () => ({
  useAuth: () => ({
    currentUser: { uid: 'test-uid' },
  }),
}));

vi.mock('@contexts/jobs/jobs-context', () => ({
  useJobs: () => ({
    createJob: vi.fn(),
    loading: false,
    error: null,
  }),
}));

vi.mock('@contexts/user/user-context', () => ({
  useUser: () => ({
    profile: { id: 'test-profile-id' },
  }),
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

vi.mock('../form-context', () => ({
  useAppForm: () => ({
    handleSubmit: vi.fn(),
    CancelButton: ({ children, onClick }: any) => (
      <button onClick={onClick}>{children}</button>
    ),
    SubmitButton: ({ children, loading }: any) => (
      <button disabled={loading}>{children}</button>
    ),
  }),
}));

describe('CreateJobForm', () => {
  it('renders create job form structure', () => {
    render(<CreateJobForm />);
    
    expect(screen.getByText('Přidat novou pracovní nabídku')).toBeInTheDocument();
    expect(screen.getByText('Vyplňte všechny potřebné informace o pracovní pozici.')).toBeInTheDocument();
  });

  it('renders form title', () => {
    render(<CreateJobForm />);
    
    expect(screen.getByRole('heading', { name: 'Přidat novou pracovní nabídku' })).toBeInTheDocument();
  });

  it('renders all form field components', () => {
    render(<CreateJobForm />);
    
    // Check that all field components are rendered
    expect(screen.getByText('Job title')).toBeInTheDocument();
    expect(screen.getByText('Company name')).toBeInTheDocument();
    expect(screen.getByText('Location')).toBeInTheDocument();
    expect(screen.getByText('Salary')).toBeInTheDocument();
    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByText('Duration')).toBeInTheDocument();
    expect(screen.getByText('Job description')).toBeInTheDocument();
    expect(screen.getByText('Tags')).toBeInTheDocument();
    expect(screen.getByText('Ubytování je zahrnuto')).toBeInTheDocument();
  });

  it('renders submit and cancel buttons', () => {
    render(<CreateJobForm />);
    
    expect(screen.getByText('Zrušit')).toBeInTheDocument();
    expect(screen.getByText('Vytvořit nabídku')).toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    const { container } = render(<CreateJobForm />);
    
    const form = container.querySelector('form');
    expect(form).toHaveClass('space-y-6');
    
    const header = container.querySelector('h2');
    expect(header).toHaveClass('font-bold', 'text-2xl', 'text-gray-900');
  });
});
