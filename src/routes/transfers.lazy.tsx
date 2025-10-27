import { createLazyFileRoute, redirect } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { SEOWrapper } from '@/components/seo/seo-wrapper';
import { TransfersList } from '@/components/vehicles/TransfersList';
import { useAuth } from '@/contexts/auth/auth-context';

export const Route = createLazyFileRoute('/transfers')({
  component: TransfersPage,
});

function TransfersPage() {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  if (!currentUser) {
    // In-app guard: redirect to home and preserve potential return url
    throw redirect({ to: '/', search: { redirect: '/transfers' } });
  }
  return (
    <SEOWrapper
      description={t(
        'vehicles.transfers.page.description',
        'Manage your vehicle transfers - initiate new transfers, confirm receipts and track the status of all transactions.'
      )}
      keywords={[
        'vehicle transfers',
        'vehicle sales',
        'vehicle purchases',
        'transactions',
      ]}
      title={t('vehicles.transfers.page.title', 'Vehicle Transfers')}
    >
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-8 text-center">
          <h1 className="mb-4 font-bold text-3xl text-gray-900">
            {t('vehicles.transfers.page.title', 'Vehicle Transfers')}
          </h1>
          <p className="mx-auto max-w-3xl text-gray-600 text-lg">
            {t(
              'vehicles.transfers.page.description',
              'Manage your vehicle transfers - initiate new transfers, confirm receipts and track the status of all transactions.'
            )}
          </p>
        </div>

        <TransfersList />
      </div>
    </SEOWrapper>
  );
}
