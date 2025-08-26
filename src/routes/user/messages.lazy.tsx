import { createLazyFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import GuestRestrictionBanner from '@/components/common/guest-restriction-banner';
import { PageLayout } from '@/components/common/page-layout';
import { MessagesPageSEO } from '@/components/seo/seo-wrapper';
import { useAuth } from '@/contexts/auth/auth-context';
import { canAccessMessenger } from '@/utils/auth-utils';

const MessagesPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  // Check if user can access messages
  const canAccess = canAccessMessenger(currentUser);

  // Show restriction banner for unauthenticated users
  if (!canAccess) {
    return (
      <MessagesPageSEO>
        <PageLayout
          description={t('messages.seo.description')}
          title={t('messages.seo.title')}
        >
          <GuestRestrictionBanner
            actionType="both"
            message={t('messages.restriction.message')}
            title={t('messages.restriction.title')}
          />
        </PageLayout>
      </MessagesPageSEO>
    );
  }

  return (
    <MessagesPageSEO>
      <PageLayout
        description={t('messages.seo.description')}
        title={t('messages.seo.title')}
      >
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 text-center">
            <h1 className="mb-4 font-bold text-4xl text-gray-900">
              {t('messages.title')}
            </h1>
            <p className="text-gray-600 text-lg">{t('messages.subtitle')}</p>
          </div>

          <div className="rounded-lg bg-gray-50 p-8 text-center">
            <div className="mb-4 text-gray-400">
              <svg
                className="mx-auto h-16 w-16"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Messages icon</title>
                <path
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
            </div>
            <h3 className="mb-2 font-semibold text-gray-900 text-lg">
              {t('messages.comingSoon.title')}
            </h3>
            <p className="text-gray-600">
              {t('messages.comingSoon.description')}
            </p>
          </div>
        </div>
      </PageLayout>
    </MessagesPageSEO>
  );
};

export const Route = createLazyFileRoute('/user/messages')({
  component: MessagesPage,
});
