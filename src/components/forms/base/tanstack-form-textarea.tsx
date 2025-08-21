import type { ComponentProps } from 'react';
import { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';
import { Label } from '../../ui/label';

interface FormTextareaProps extends ComponentProps<'textarea'> {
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

const TanStackFormTextarea = forwardRef<HTMLTextAreaElement, FormTextareaProps>(
  ({ className, label, error, helperText, field, id, ...props }, ref) => {
    const textareaId = useId();
    const finalId = id || textareaId;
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
        <textarea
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
        />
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

TanStackFormTextarea.displayName = 'TanStackFormTextarea';

export { TanStackFormTextarea };
