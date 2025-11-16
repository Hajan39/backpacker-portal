import { useAuth } from '@contexts/auth/auth-context';
import { useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { CreateTravelPlanPageSEO } from '@/components/seo/seo-wrapper';
import { TravelService } from '@/services/travel/travel-service';
import { PageLayout } from '@/components/common/page-layout';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { TravelPlanForm } from '@/components/forms/travel/travel-plan-form';
import type { CreateTravelPlanData, UpdateTravelPlanData } from '@/types/travel';

const CreateTravelPlanPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) {
      navigate({ to: '/travel' });
    }
  }, [currentUser, navigate]);

  const handleSubmit = async (data: Omit<CreateTravelPlanData, 'owner_id' | 'created_at' | 'updated_at' | 'id'> | UpdateTravelPlanData) => {
    if (!currentUser) {
      throw new Error('You must be logged in to create a travel plan');
    }

    // Ensure owner_id is set
    // Type assertion is safe here because we know this is create, not update
    const planData: CreateTravelPlanData = {
      title: data.title!,
      destinations: data.destinations,
      start_date: data.start_date,
      end_date: data.end_date,
      notes: data.notes,
      visibility: data.visibility as string,
      participant_ids: data.participant_ids,
      itinerary: data.itinerary,
      owner_id: currentUser.id,
    };

    const created = await TravelService.createPlan(planData, currentUser);

    // Navigate to the created plan
    navigate({
      to: '/travel/$planId',
      params: { planId: created.id },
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
      <PageLayout
        title="Create New Travel Plan"
        maxWidth="lg"
      >
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => navigate({ to: '/travel' })}
          className="mb-6 flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Travel Plans
        </Button>

        {/* Form */}
        <TravelPlanForm
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          submitLabel="Create Plan"
          cancelLabel="Cancel"
        />
      </PageLayout>
    </CreateTravelPlanPageSEO>
  );
};

export default CreateTravelPlanPage;
