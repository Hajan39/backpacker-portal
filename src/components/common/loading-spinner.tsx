import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';

interface LoadingSpinnerProps extends ComponentProps<'div'> {
  size?: 'sm' | 'md' | 'lg';
}

import type React from 'react';

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  className = '',
  ...props
}) => {
  const { t } = useTranslation();

  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  return (
    <div
      className={`animate-spin rounded-full border-2 border-primary-200 border-t-primary-600 ${sizeClasses[size]} ${className}`}
      {...props}
    >
      <span className="sr-only">{t('common.loading', 'Loading...')}</span>
    </div>
  );
};
