import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ExampleForm from '../example-form';

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

// Mock useAppForm
vi.mock('../form-context', () => ({
  useAppForm: () => ({
    AppField: ({ children }: any) => children({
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
    }),
    SubmitButton: ({ children, ...props }: any) => (
      <button type="submit" {...props}>{children}</button>
    ),
    CancelButton: ({ children, onClick, ...props }: any) => (
      <button type="button" onClick={onClick} {...props}>{children}</button>
    ),
    handleSubmit: vi.fn(),
    state: {
      values: {
        first_name: '',
        last_name: '',
        email: '',
        message: '',
        newsletter: false,
        category: '',
      },
    },
  }),
}));

describe('ExampleForm', () => {
  it('renders form fields', () => {
    render(<ExampleForm onSubmit={vi.fn()} />);

    expect(screen.getByText('First Name')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();
  });
});
