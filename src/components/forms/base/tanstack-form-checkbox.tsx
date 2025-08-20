import * as React from 'react';
import { cn } from '@/lib/utils';
import { Checkbox } from '../../ui/checkbox';
import { Label } from '../../ui/label';

interface FormCheckboxProps
  extends Omit<
    React.ComponentProps<typeof Checkbox>,
    'checked' | 'onCheckedChange'
  > {
  label?: string;
  error?: string;
  helperText?: string;
  field: {
    state: {
      value: boolean;
      meta: {
        errors?: string[];
        isTouched?: boolean;
      };
    };
    handleChange: (value: boolean) => void;
    handleBlur: () => void;
  };
}

const TanStackFormCheckbox = React.forwardRef<
  HTMLButtonElement,
  FormCheckboxProps
>(({ className, label, error, helperText, field, id, ...props }, ref) => {
  const checkboxId = id || React.useId();
  const fieldError = field.state.meta.isTouched
    ? field.state.meta.errors?.[0]
    : undefined;
  const displayError = error || fieldError;

  return (
    <div className="space-y-2">
      <div className="flex items-center space-x-2">
        <Checkbox
          checked={field.state.value}
          className={cn(displayError && 'border-red-500', className)}
          id={checkboxId}
          onBlur={field.handleBlur}
          onCheckedChange={(checked) => field.handleChange(checked as boolean)}
          ref={ref}
          {...props}
        />
        {label && (
          <Label
            className="cursor-pointer font-medium text-primary-800 text-sm"
            htmlFor={checkboxId}
          >
            {label}
          </Label>
        )}
      </div>
      {displayError && (
        <p
          className="text-red-600 text-sm"
          id={`${checkboxId}-error`}
          role="alert"
        >
          {displayError}
        </p>
      )}
      {helperText && !displayError && (
        <p className="text-gray-500 text-sm" id={`${checkboxId}-description`}>
          {helperText}
        </p>
      )}
    </div>
  );
});

TanStackFormCheckbox.displayName = 'TanStackFormCheckbox';

export { TanStackFormCheckbox };
