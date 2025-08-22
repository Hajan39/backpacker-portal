# Form Composition System

Tento systém používá TanStack Form Composition API pro vytvoření čistého a konzistentního způsobu práce s formuláři.

## 🚀 Výhody

- **Čistší syntax**: `form.TextField` místo `<TanStackFormInput field={...} />`
- **Type safety**: Plná TypeScript podpora
- **Konzistentní UX**: Všechny formuláře používají stejný design pattern
- **Lepší maintainability**: Centralizované komponenty
- **Accessibility**: Built-in ARIA labels a form associations

## 📖 Použití

### Základní struktura

```tsx
import { useAppForm } from './form-context';

const MyForm = () => {
  const form = useAppForm({
    defaultValues: {
      firstName: '',
      lastName: '',
    },
    onSubmit: async ({ value }) => {
      console.log('Form data:', value);
    },
  });

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      void form.handleSubmit();
    }}>
      <form.AppField name="firstName">
        {(field) => (
          <field.TextField
            label="First Name"
            placeholder="Enter your first name"
            required
          />
        )}
      </form.AppField>
      
      <form.AppField name="lastName">
        {(field) => (
          <field.TextField
            label="Last Name"
            placeholder="Enter your last name"
            required
          />
        )}
      </form.AppField>
      
      <form.SubmitButton>Submit</form.SubmitButton>
    </form>
  );
};
```

### Dostupné field komponenty

#### TextField
```tsx
<field.TextField
  label="Email"
  type="email"
  placeholder="Enter your email"
  required
  error="Custom error message"
  helperText="Helper text below input"
/>
```

#### Textarea
```tsx
<field.Textarea
  label="Message"
  placeholder="Enter your message"
  rows={4}
  required
/>
```

#### Select
```tsx
<field.Select
  label="Category"
  options={[
    { value: '', label: 'Select...' },
    { value: 'general', label: 'General' },
    { value: 'support', label: 'Support' },
  ]}
  required
/>
```

#### Checkbox
```tsx
<field.Checkbox
  label="Subscribe to newsletter"
/>
```

### Dostupné form komponenty

#### SubmitButton
```tsx
<form.SubmitButton loading={isSubmitting}>
  Submit
</form.SubmitButton>
```

#### CancelButton
```tsx
<form.CancelButton onClick={handleCancel}>
  Cancel
</form.CancelButton>
```

## 🔧 Konfigurace

### Form Context
Form context je definován v `form-context.tsx` a poskytuje:

- `useAppForm` - Custom hook pro vytvoření formuláře
- `fieldContext` a `formContext` - Context providers
- Pre-bound field komponenty

### Přidání nové field komponenty

1. Vytvořte novou komponentu v `form-context.tsx`
2. Přidejte ji do `fieldComponents` v `createFormHook`
3. Použijte `useFieldContext<T>()` pro typování

```tsx
function NumberField({ name, label, ...props }) {
  const field = useFieldContext<number>();
  // ... implementace
}

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField,
    Textarea,
    Select,
    Checkbox,
    NumberField, // ← nová komponenta
  },
});
```

## 📝 Příklady

### Komplexní formulář
```tsx
const ComplexForm = () => {
  const form = useAppForm({
    defaultValues: {
      personal: {
        firstName: '',
        lastName: '',
        email: '',
      },
      preferences: {
        newsletter: false,
        category: '',
      },
      message: '',
    },
    onSubmit: async ({ value }) => {
      await submitForm(value);
    },
  });

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      void form.handleSubmit();
    }}>
      <div className="grid grid-cols-2 gap-4">
        <form.AppField name="personal.firstName">
          {(field) => (
            <field.TextField label="First Name" required />
          )}
        </form.AppField>
        
        <form.AppField name="personal.lastName">
          {(field) => (
            <field.TextField label="Last Name" required />
          )}
        </form.AppField>
      </div>
      
      <form.AppField name="personal.email">
        {(field) => (
          <field.TextField
            label="Email"
            type="email"
            required
          />
        )}
      </form.AppField>
      
      <form.AppField name="preferences.category">
        {(field) => (
          <field.Select
            label="Category"
            options={categoryOptions}
            required
          />
        )}
      </form.AppField>
      
      <form.AppField name="preferences.newsletter">
        {(field) => (
          <field.Checkbox label="Subscribe to newsletter" />
        )}
      </form.AppField>
      
      <form.AppField name="message">
        {(field) => (
          <field.Textarea
            label="Message"
            rows={4}
            required
          />
        )}
      </form.AppField>
      
      <form.SubmitButton>Submit</form.SubmitButton>
    </form>
  );
};
```

## 🧪 Testování

Formuláře lze testovat pomocí React Testing Library:

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MyForm from './MyForm';

describe('MyForm', () => {
  it('renders form fields', () => {
    render(<MyForm />);
    
    expect(screen.getByLabelText('First Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Last Name')).toBeInTheDocument();
  });
});
```

## 🔄 Migrace ze starého systému

### Před (starý systém)
```tsx
import { TanStackFormInput } from './base/tanstack-form-input';

const form = useForm({
  defaultValues: { firstName: '' },
  onSubmit: ({ value }) => console.log(value),
});

<TanStackFormInput
  field={form.field({ name: 'firstName' })}
  label="First Name"
  required
/>
```

### Po (nový systém)
```tsx
import { useAppForm } from './form-context';

const form = useAppForm({
  defaultValues: { firstName: '' },
  onSubmit: ({ value }) => console.log(value),
});

<form.AppField name="firstName">
  {(field) => (
    <field.TextField
      label="First Name"
      required
    />
  )}
</form.AppField>
```

## 📚 Reference

- [TanStack Form Composition Guide](https://tanstack.com/form/v1/docs/framework/react/guides/form-composition)
- [TanStack Form API Reference](https://tanstack.com/form/v1/docs/framework/react/api)
