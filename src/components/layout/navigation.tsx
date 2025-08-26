import { useAuth } from '@contexts/auth/auth-context';
import { Link } from '@tanstack/react-router';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { canAccessCommunity, canSubmitFeedback } from '@/utils/auth-utils';

type NavigationProps = {
  className?: string;
};

const Navigation: React.FC<NavigationProps> = ({ className = '' }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  return (
    <nav className={`flex items-center gap-2 ${className}`}>
      <Link
        activeProps={{
          className:
            'font-semibold text-primary-800 bg-primary-100 rounded-md shadow-soft border border-primary-200',
        }}
        className="rounded-md px-3 py-2 font-medium text-gray-800 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
        to="/marketplace/jobs"
      >
        {t('navigation.jobs')}
      </Link>

      <Link
        activeOptions={{ exact: true }}
        activeProps={{
          className:
            'font-semibold text-primary-800 bg-primary-100 rounded-md shadow-soft border border-primary-200',
        }}
        className="rounded-md px-3 py-2 font-medium text-gray-800 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
        to="/marketplace/vehicles"
      >
        {t('navigation.vehicles', 'Vehicles')}
      </Link>

      <Link
        activeProps={{
          className:
            'font-semibold text-primary-800 bg-primary-100 rounded-md shadow-soft border border-primary-200',
        }}
        className="rounded-md px-3 py-2 font-medium text-gray-800 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
        to="/travel"
      >
        {t('navigation.travel')}
      </Link>

      {canAccessCommunity(currentUser) && (
        <Link
          activeProps={{
            className:
              'font-semibold text-primary-800 bg-primary-100 rounded-md shadow-soft border border-primary-200',
          }}
          className="rounded-md px-3 py-2 font-medium text-gray-800 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
          to="/community"
        >
          {t('navigation.community', 'Komunita')}
        </Link>
      )}

      {canSubmitFeedback(currentUser) && (
        <Link
          activeProps={{
            className:
              'font-semibold text-primary-800 bg-primary-100 rounded-md shadow-soft border border-primary-200',
          }}
          className="rounded-md px-3 py-2 font-medium text-gray-800 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
          to="/feedback"
        >
          {t('navigation.feedback', 'Feedback')}
        </Link>
      )}
    </nav>
  );
};

export default Navigation;
