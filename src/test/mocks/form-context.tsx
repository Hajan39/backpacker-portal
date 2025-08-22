import { vi } from 'vitest';

// Universal mock for useAppForm
export const mockUseAppForm = () => ({
  AppField: ({ children }: any) =>
    children({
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
            <input id={name} name={name} type="checkbox" {...props} />
            {label}
          </label>
        </div>
      ),
      Button: ({ children, ...props }: any) => (
        <button {...props}>{children}</button>
      ),
      ImagesUpload: ({ name, label, ...props }: any) => (
        <div>
          <label htmlFor={name}>{label}</label>
          <input id={name} multiple name={name} type="file" {...props} />
        </div>
      ),
      TagsInput: ({ name, label, ...props }: any) => (
        <div>
          <label htmlFor={name}>{label}</label>
          <input id={name} name={name} type="text" {...props} />
        </div>
      ),
    }),
  SubmitButton: ({ children, ...props }: ButtonProps) => (
    <button type="submit" {...props}>
      {children}
    </button>
  ),
  CancelButton: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} type="button" {...props}>
      {children}
    </button>
  ),
  Button: ({ children, ...props }: any) => (
    <button {...props}>{children}</button>
  ),
  setFieldValue: vi.fn(),
  handleSubmit: vi.fn(),
  state: {
    values: {
      firstName: '',
      lastName: '',
      email: '',
      message: '',
      newsletter: false,
      category: '',
      type: 'feature',
      priority: 'medium',
      title: '',
      description: '',
      tags: [],
      // Add more default values as needed
    },
  },
});

// Mock for @tanstack/react-form
export const mockTanStackForm = () => ({
  useForm: () => ({
    field: ({ name }: { name: string }) => ({
      state: {
        value: name === 'price' ? 0 : 'EUR',
        meta: {
          errors: [],
          isTouched: false,
        },
      },
      handleChange: vi.fn(),
      handleBlur: vi.fn(),
    }),
    handleSubmit: vi.fn(),
  }),
  createFormHookContexts: () => ({
    fieldContext: {},
    formContext: {},
    useFieldContext: () => ({}),
    useFormContext: () => ({}),
  }),
});
