import { useAuth } from '@contexts/auth/auth-context';
import { Link } from '@tanstack/react-router';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { canAccessCommunity } from '@/utils/auth-utils';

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
            'font-semibold text-blue-700 bg-gradient-to-r from-blue-50 to-teal-50 rounded-lg shadow-md border border-blue-200',
        }}
        className="rounded-lg px-4 py-2 font-medium text-gray-700 transition-all hover:bg-gradient-to-r hover:from-blue-50 hover:to-teal-50 hover:text-blue-700 hover:shadow-sm"
        to="/marketplace/jobs"
      >
        {t('navigation.jobs')}
      </Link>

      <Link
        activeOptions={{ exact: true }}
        activeProps={{
          className:
            'font-semibold text-blue-700 bg-gradient-to-r from-blue-50 to-teal-50 rounded-lg shadow-md border border-blue-200',
        }}
        className="rounded-lg px-4 py-2 font-medium text-gray-700 transition-all hover:bg-gradient-to-r hover:from-blue-50 hover:to-teal-50 hover:text-blue-700 hover:shadow-sm"
        to="/marketplace/listings"
      >
        {t('navigation.listings', 'Listings')}
      </Link>

      <Link
        activeProps={{
          className:
            'font-semibold text-blue-700 bg-gradient-to-r from-blue-50 to-teal-50 rounded-lg shadow-md border border-blue-200',
        }}
        className="rounded-lg px-4 py-2 font-medium text-gray-700 transition-all hover:bg-gradient-to-r hover:from-blue-50 hover:to-teal-50 hover:text-blue-700 hover:shadow-sm"
        to="/travel"
      >
        {t('navigation.travel', 'Travel')}
      </Link>

      {canAccessCommunity(currentUser) && (
        <Link
          activeProps={{
            className:
              'font-semibold text-blue-700 bg-gradient-to-r from-blue-50 to-teal-50 rounded-lg shadow-md border border-blue-200',
          }}
          className="rounded-lg px-4 py-2 font-medium text-gray-700 transition-all hover:bg-gradient-to-r hover:from-blue-50 hover:to-teal-50 hover:text-blue-700 hover:shadow-sm"
          to="/community"
        >
          {t('navigation.community', 'Komunita')}
        </Link>
      )}

      {/* Groups & Stories - připraveno pro budoucí fázi */}
      {/* 
      <Link to="/groups">{t('navigation.groups', 'Groups')}</Link>
      <Link to="/travel-logs">{t('navigation.travel_stories', 'Stories')}</Link>
      */}
    </nav>
  );
};

export default Navigation;
