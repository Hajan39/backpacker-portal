import type { ComponentProps } from 'react';
import { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';
import { Label } from '../../ui/label';

type FormSelectOption = {
  value: string;
  label: string;
};

interface FormSelectProps
  extends Omit<ComponentProps<'select'>, 'value' | 'onChange'> {
  label?: string;
  error?: string;
  helperText?: string;
  options: FormSelectOption[];
  field: {
    state: {
      value: string;
      meta: {
        errors?: string[];
        isTouched?: boolean;
      };
    };
    handleChange: (value: string) => void;
    handleBlur: () => void;
  };
}

const TanStackFormSelect = forwardRef<HTMLSelectElement, FormSelectProps>(
  (
    { className, label, error, helperText, options, field, id, ...props },
    ref
  ) => {
    const selectId = useId();
    const finalId = id || selectId;
    const fieldError = field.state.meta.isTouched
      ? field.state.meta.errors?.[0]
      : undefined;
    const displayError = error || fieldError;

    return (
      <div className="space-y-2">
        {label && (
          <Label
            className="font-medium text-gray-700 text-sm"
            htmlFor={finalId}
          >
            {label}
          </Label>
        )}
        <select
          aria-describedby={
            displayError || helperText
              ? `${finalId}-${displayError ? 'error' : 'description'}`
              : undefined
          }
          aria-invalid={displayError ? 'true' : 'false'}
          className={cn(
            'w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500',
            displayError &&
              'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/50',
            className
          )}
          id={finalId}
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
          ref={ref}
          value={field.state.value}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {displayError && (
          <p
            className="text-red-600 text-sm"
            id={`${finalId}-error`}
            role="alert"
          >
            {displayError}
          </p>
        )}
        {helperText && !displayError && (
          <p className="text-gray-500 text-sm" id={`${finalId}-description`}>
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

TanStackFormSelect.displayName = 'TanStackFormSelect';

export { TanStackFormSelect };
