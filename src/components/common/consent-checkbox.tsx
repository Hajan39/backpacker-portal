import type React from 'react';

type ConsentCheckboxProps = {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  hasError?: boolean;
  errorMessage?: string;
  icon?: React.ReactNode;
  iconColor?: string;
  onChange: (checked: boolean) => void;
  className?: string;
};

const ConsentCheckbox: React.FC<ConsentCheckboxProps> = ({
  id,
  title,
  description,
  checked,
  disabled = false,
  hasError = false,
  errorMessage,
  icon,
  iconColor = 'text-blue-500',
  onChange,
  className = '',
}) => {
  return (
    <div
      className={`flex items-start justify-between rounded-lg border p-3 ${
        hasError ? 'border-danger-200 bg-danger-50' : 'border-gray-200 bg-white'
      } ${className}`}
    >
      <div className="flex flex-1 items-start gap-3">
        {icon && (
          <div className={`h-5 w-5 flex-shrink-0 ${iconColor}`}>{icon}</div>
        )}
        <div className="flex-1">
          <h4 className="font-medium text-gray-900 text-sm">{title}</h4>
          <p className="mt-1 text-gray-600 text-xs">{description}</p>
          {hasError && errorMessage && (
            <p className="mt-1 text-danger-600 text-xs">{errorMessage}</p>
          )}
        </div>
      </div>
      <label className="flex items-center">
        <input
          checked={checked}
          className={`h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500 ${
            hasError ? 'border-danger-300' : ''
          }`}
          disabled={disabled}
          id={id}
          onChange={(e) => onChange(e.target.checked)}
          type="checkbox"
        />
      </label>
    </div>
  );
};

export default ConsentCheckbox;
