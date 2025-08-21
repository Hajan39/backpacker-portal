import type { ComponentProps } from 'react';
import { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

interface FormInputProps extends ComponentProps<typeof Input> {
  label?: string;
  error?: string;
  helperText?: string;
}

const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const inputId = useId();
    const finalId = id || inputId;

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
        <Input
          aria-describedby={
            error || helperText
              ? `${finalId}-${error ? 'error' : 'description'}`
              : undefined
          }
          aria-invalid={error ? 'true' : 'false'}
          className={cn(
            error &&
              'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/50',
            className
          )}
          id={finalId}
          ref={ref}
          {...props}
        />
        {error && (
          <p
            className="text-red-600 text-sm"
            id={`${finalId}-error`}
            role="alert"
          >
            {error}
          </p>
        )}
        {helperText && !error && (
          <p className="text-gray-500 text-sm" id={`${finalId}-description`}>
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

FormInput.displayName = 'FormInput';

export { FormInput };
