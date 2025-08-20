import * as React from 'react';
import { cn } from '@/lib/utils';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';

interface FormInputProps extends React.ComponentProps<typeof Input> {
  label?: string;
  error?: string;
  helperText?: string;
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

const TanStackFormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
  ({ className, label, error, helperText, field, id, ...props }, ref) => {
    const inputId = id || React.useId();
    const fieldError = field.state.meta.isTouched
      ? field.state.meta.errors?.[0]
      : undefined;
    const displayError = error || fieldError;

    return (
      <div className="space-y-2">
        {label && (
          <Label
            className="font-medium text-gray-700 text-sm"
            htmlFor={inputId}
          >
            {label}
          </Label>
        )}
        <Input
          aria-describedby={
            displayError || helperText
              ? `${inputId}-${displayError ? 'error' : 'description'}`
              : undefined
          }
          aria-invalid={displayError ? 'true' : 'false'}
          className={cn(
            displayError &&
              'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/50',
            className
          )}
          id={inputId}
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
          ref={ref}
          value={field.state.value}
          {...props}
        />
        {displayError && (
          <p
            className="text-red-600 text-sm"
            id={`${inputId}-error`}
            role="alert"
          >
            {displayError}
          </p>
        )}
        {helperText && !displayError && (
          <p className="text-gray-500 text-sm" id={`${inputId}-description`}>
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

TanStackFormInput.displayName = 'TanStackFormInput';

export { TanStackFormInput };
