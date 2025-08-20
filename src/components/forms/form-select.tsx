import * as React from 'react';
import { cn } from '@/lib/utils';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

interface FormSelectProps {
  label?: string;
  error?: string;
  helperText?: string;
  placeholder?: string;
  options: Array<{ value: string; label: string }>;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

const FormSelect = React.forwardRef<HTMLButtonElement, FormSelectProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      placeholder,
      options,
      value,
      onValueChange,
      disabled,
      required,
    },
    ref
  ) => {
    const selectId = React.useId();

    return (
      <div className="space-y-2">
        {label && (
          <Label
            className="font-medium text-gray-700 text-sm"
            htmlFor={selectId}
          >
            {label}
            {required && <span className="ml-1 text-red-500">*</span>}
          </Label>
        )}
        <Select disabled={disabled} onValueChange={onValueChange} value={value}>
          <SelectTrigger
            aria-describedby={
              error || helperText
                ? `${selectId}-${error ? 'error' : 'description'}`
                : undefined
            }
            aria-invalid={error ? 'true' : 'false'}
            className={cn(
              error &&
                'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/50',
              className
            )}
            id={selectId}
            ref={ref}
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {error && (
          <p
            className="text-red-600 text-sm"
            id={`${selectId}-error`}
            role="alert"
          >
            {error}
          </p>
        )}
        {helperText && !error && (
          <p className="text-gray-500 text-sm" id={`${selectId}-description`}>
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

FormSelect.displayName = 'FormSelect';

export { FormSelect };
