import { createLazyFileRoute, redirect } from '@tanstack/react-router';
import { SEOWrapper } from '@/components/seo/seo-wrapper';
import { TransfersList } from '@/components/vehicles/TransfersList';
import { useAuth } from '@/contexts/auth/auth-context';

export const Route = createLazyFileRoute('/transfers')({
  component: TransfersPage,
});

function TransfersPage() {
  const { currentUser } = useAuth();
  if (!currentUser) {
    // In-app guard: redirect to home and preserve potential return url
    throw redirect({ to: '/', search: { redirect: '/transfers' } });
  }
  return (
    <SEOWrapper
      description="Spravujte své převody vozidel - iniciujte nové převody, potvrzujte převzetí
            a sledujte stav všech transakcí."
      keywords={[
        'převody vozidel',
        'prodej vozidel',
        'nákup vozidel',
        'transakce',
      ]}
      title="Převody vozidel"
    >
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-8 text-center">
          <h1 className="mb-4 font-bold text-3xl text-gray-900">
            Převody vozidel
          </h1>
          <p className="mx-auto max-w-3xl text-gray-600 text-lg">
            Spravujte své převody vozidel - iniciujte nové převody, potvrzujte
            převzetí a sledujte stav všech transakcí.
          </p>
        </div>

        <TransfersList />
      </div>
    </SEOWrapper>
  );
}
