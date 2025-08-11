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
    <nav className={`flex items-center gap-2 ${className}`}>
      <Link
        activeProps={{
          className:
            'font-semibold text-primary-800 bg-primary-100 rounded-md shadow-soft',
        }}
        className="px-3 py-2 rounded-md font-medium text-gray-800 transition-colors hover:text-primary-700 hover:bg-primary-50"
        to="/jobs"
      >
        {t('navigation.jobs')}
      </Link>

      <Link
        activeOptions={{ exact: true }}
        activeProps={{
          className:
            'font-semibold text-primary-800 bg-primary-100 rounded-md shadow-soft',
        }}
        className="px-3 py-2 rounded-md font-medium text-gray-800 transition-colors hover:text-primary-700 hover:bg-primary-50"
        to="/vehicles"
      >
        {t('navigation.vehicles', 'Vozidla')}
      </Link>

      <Link
        activeProps={{
          className:
            'font-semibold text-primary-800 bg-primary-100 rounded-md shadow-soft',
        }}
        className="px-3 py-2 rounded-md font-medium text-gray-800 transition-colors hover:text-primary-700 hover:bg-primary-50"
        to="/travel"
      >
        {t('navigation.travel')}
      </Link>

      <Link
        activeProps={{
          className:
            'font-semibold text-primary-800 bg-primary-100 rounded-md shadow-soft',
        }}
        className="px-3 py-2 rounded-md font-medium text-gray-800 transition-colors hover:text-primary-700 hover:bg-primary-50"
        to="/community"
      >
        {t('navigation.community')}
      </Link>
    </nav>
  );
};

export default Navigation;
