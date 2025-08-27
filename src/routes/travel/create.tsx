import { useAuth } from '@contexts/auth/auth-context';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { CreateTravelPlanForm } from '@/components/forms/travel/create-travel-plan-form';
import { CreateTravelPlanPageSEO } from '@/components/seo/seo-wrapper';
import type { TravelPlan } from '@/types/travel';

const CreateTravelPlanPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) {
      navigate({ to: '/travel' });
    }
  }, [currentUser, navigate]);

  const handlePlanCreated = (plan: TravelPlan) => {
    // Navigate to the created plan
    navigate({
      to: '/travel/$planId',
      params: { planId: plan.id },
    });
  };

  const handleCancel = () => {
    navigate({ to: '/travel' });
  };

  if (!currentUser) {
    return null;
  }

  return (
    <CreateTravelPlanPageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="mb-2 font-bold text-3xl text-gray-900">
              {t('travel.page.title', 'Create New Travel Plan')}
            </h1>
            <p className="text-primary-700">
              {t(
                'travel.page.description',
                'Plan your next adventure and share it with fellow travelers'
              )}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <CreateTravelPlanForm
              currentUser={currentUser}
              onCancel={handleCancel}
              onPlanCreated={handlePlanCreated}
            />
          </div>
        </div>
      </div>
    </CreateTravelPlanPageSEO>
  );
};

export const Route = createFileRoute('/travel/create')({
  component: CreateTravelPlanPage,
});
