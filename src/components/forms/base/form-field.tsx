import * as React from 'react';
import { cn } from '@/lib/utils';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';

interface FormFieldProps extends React.ComponentProps<typeof Input> {
  label?: string;
  error?: string;
  helperText?: string;
}

const FormField = React.forwardRef<HTMLInputElement, FormFieldProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const inputId = id || React.useId();

    return (
      <div className="space-y-2">
        {label && (
          <Label
            className="font-medium text-primary-800 text-sm"
            htmlFor={inputId}
          >
            {label}
          </Label>
        )}
        <Input
          aria-describedby={
            error || helperText
              ? `${inputId}-${error ? 'error' : 'description'}`
              : undefined
          }
          aria-invalid={error ? 'true' : 'false'}
          className={cn(
            error &&
              'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/50',
            className
          )}
          id={inputId}
          ref={ref}
          {...props}
        />
        {error && (
          <p
            className="text-red-600 text-sm"
            id={`${inputId}-error`}
            role="alert"
          >
            {error}
          </p>
        )}
        {helperText && !error && (
          <p className="text-primary-600 text-sm" id={`${inputId}-description`}>
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

FormField.displayName = 'FormField';

export { FormField };
