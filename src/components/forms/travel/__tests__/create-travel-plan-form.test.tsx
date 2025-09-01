import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CreateTravelPlanForm } from '../create-travel-plan-form';

// Mock dependencies
vi.mock('@services/travel/travel-service', () => ({
  TravelService: {
    createPlan: vi.fn(),
  },
}));

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
}));

// Mock useAppForm
vi.mock('../../form-context', () => ({
  useAppForm: ({ onSubmit, defaultValues }: any) => ({
    AppField: ({ name, children }: any) => {
      const fieldValue = (defaultValues || {})[name] || '';

      return children({
        state: { value: fieldValue },
        handleChange: vi.fn(),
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
      });
    },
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

const mockUser = {
  uid: 'test-uid',
  email: 'test@example.com',
} as any;

describe('CreateTravelPlanForm', () => {
  it('renders travel plan form structure', () => {
    render(<CreateTravelPlanForm currentUser={mockUser} onPlanCreated={vi.fn()} />);

    expect(screen.getByText('Trip Title')).toBeInTheDocument();
    expect(screen.getByText('Start Date')).toBeInTheDocument();
    expect(screen.getByText('End Date')).toBeInTheDocument();
    expect(screen.getByText('Destinations')).toBeInTheDocument();
    expect(screen.getByText('Additional Notes')).toBeInTheDocument();
  });

  it('renders form title field', () => {
    render(<CreateTravelPlanForm currentUser={mockUser} onPlanCreated={vi.fn()} />);

    expect(screen.getByText('Trip Title')).toBeInTheDocument();
  });

  it('renders date fields', () => {
    render(<CreateTravelPlanForm currentUser={mockUser} onPlanCreated={vi.fn()} />);

    expect(screen.getByText('Start Date')).toBeInTheDocument();
    expect(screen.getByText('End Date')).toBeInTheDocument();
  });

  it('renders destinations field', () => {
    render(<CreateTravelPlanForm currentUser={mockUser} onPlanCreated={vi.fn()} />);

    expect(screen.getByText('Destinations')).toBeInTheDocument();
  });

  it('renders notes field', () => {
    render(<CreateTravelPlanForm currentUser={mockUser} onPlanCreated={vi.fn()} />);

    expect(screen.getByText('Additional Notes')).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<CreateTravelPlanForm currentUser={mockUser} onPlanCreated={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Create Plan' })).toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    const { container } = render(<CreateTravelPlanForm currentUser={mockUser} onPlanCreated={vi.fn()} />);

    const form = container.querySelector('form');
    expect(form).toHaveClass('space-y-6');

    const grid = container.querySelector('.grid');
    expect(grid).toHaveClass('grid-cols-1', 'gap-4', 'md:grid-cols-2');
  });
});
