import { Link } from '@tanstack/react-router';
import type React from 'react';
import { useTranslation } from 'react-i18next';

// import { useAuth } from '../../contexts/auth/auth-context';

interface NavigationProps {
  className?: string;
}

const Navigation: React.FC<NavigationProps> = ({ className = '' }) => {
  const { t } = useTranslation();

  return (
    <nav className={`flex items-center space-x-8 ${className}`}>
      <Link
        activeProps={{
          className: 'font-semibold text-blue-600 border-b-2 border-blue-600',
        }}
        className="pb-1 font-medium text-gray-700 transition-colors hover:text-blue-600"
        to="/jobs"
      >
        {t('navigation.jobs')}
      </Link>

      <Link
        activeOptions={{ exact: true }}
        activeProps={{
          className: 'font-semibold text-blue-600 border-b-2 border-blue-600',
        }}
        className="pb-1 font-medium text-gray-700 transition-colors hover:text-blue-600"
        to="/vehicles"
      >
        {t('navigation.vehicles', 'Vozidla')}
      </Link>

      <Link
        activeProps={{
          className: 'font-semibold text-blue-600 border-b-2 border-blue-600',
        }}
        className="pb-1 font-medium text-gray-700 transition-colors hover:text-blue-600"
        to="/travel"
      >
        {t('navigation.travel')}
      </Link>

      <Link
        activeProps={{
          className: 'font-semibold text-blue-600 border-b-2 border-blue-600',
        }}
        className="pb-1 font-medium text-gray-700 transition-colors hover:text-blue-600"
        to="/community"
      >
        {t('navigation.community')}
      </Link>
    </nav>
  );
};

export default Navigation;
