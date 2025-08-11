import { forwardRef, type InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  className?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="space-y-2">
        {label && (
          <label
            className="block font-medium text-gray-700 text-sm"
            htmlFor={props.id}
          >
            {label}
          </label>
        )}
        <input
          className={`w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 ${
            error
              ? 'border-error-500 focus:border-error-500 focus:ring-error-500'
              : ''
          } ${className}`}
          ref={ref}
          {...props}
        />
        {error && <p className="text-danger-600 text-sm">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
