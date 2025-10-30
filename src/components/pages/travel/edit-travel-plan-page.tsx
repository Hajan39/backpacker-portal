import TravelBasicsForm from '@components/forms/travel/travel-basics-form';
import TravelItineraryForm from '@components/forms/travel/travel-itinerary-form';
import TravelParticipantsForm from '@components/forms/travel/travel-participants-form';
import { useAuth } from '@contexts/auth/auth-context';
import { TravelService } from '@services/travel/travel-service';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@ui/button';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { PageLayout } from '@/components/common/page-layout';
import { Route } from '@/routes/me/travel.$id';
import type { TravelPlan, UpdateTravelPlanData } from '@/types/travel';

const EditTravelPlanPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { id: planId } = Route.useParams();

  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [form, setForm] = useState<UpdateTravelPlanData>({});
  const { data, isLoading: loading, isError, error } = useQuery<TravelPlan | null, Error>({
    queryKey: ['travel-plan', planId],
    queryFn: () => TravelService.getById(planId),
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setPlan(data);
      setForm({
        title: data.title,
        notes: data.notes || '',
        start_date: data.start_date,
        end_date: data.end_date,
        destinations: data.destinations || [],
        itinerary: data.itinerary || [],
        participant_ids: data.participant_ids || [],
        visibility: data.visibility,
      });
    }
  }, [data]);

  const updateField = (key: keyof UpdateTravelPlanData, value: unknown) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (!currentUser) {
      return;
    }
    if (!plan) {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const updated = await TravelService.updatePlan(
        plan.id,
        form,
        currentUser
      );
      setPlan(updated);
      navigate({ to: '/travel/my' });
    } catch {
      setFormError('Failed to update travel plan');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <PageLayout title="Edit Travel Plan">
        <div className="p-6 text-gray-600">Loading…</div>
      </PageLayout>
    );
  }

  if (isError) {
    return (
      <PageLayout title="Edit Travel Plan">
        <div className="p-6 text-red-700">{formError || error?.message || 'Failed to load travel plan'}</div>
      </PageLayout>
    );
  }

  if (!plan) {
    return (
      <PageLayout title="Edit Travel Plan">
        <div className="p-6 text-gray-600">Travel plan not found.</div>
      </PageLayout>
    );
  }

  if (!currentUser) {
    return (
      <PageLayout title="Edit Travel Plan">
        <div className="p-6 text-gray-600">
          You must be logged in to edit travel plans.
        </div>
      </PageLayout>
    );
  }

  if (!plan || plan.owner_id !== currentUser.id) {
    return (
      <PageLayout title="Edit Travel Plan">
        <div className="p-6 text-gray-600">
          You don't have permission to edit this travel plan.
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout title={`Edit: ${plan.title}`}>
      <div className="mx-auto max-w-3xl space-y-6 p-4">
        <div className="rounded-lg border bg-white p-4">
          <div className="mb-4 font-semibold text-gray-900">
            Basic Information
          </div>
          <TravelBasicsForm
            initialData={{
              title: form.title || '',
              notes: form.notes || '',
              visibility: form.visibility as 'PRIVATE' | 'PUBLIC' || 'PRIVATE',
            }}
            onSubmit={(data) => {
              updateField('title', data.title);
              updateField('notes', data.notes);
              updateField('visibility', data.visibility);
              return Promise.resolve();
            }}
          />
        </div>

        <div className="rounded-lg border bg-white p-4">
          <div className="mb-4 font-semibold text-gray-900">Itinerary</div>
          <TravelItineraryForm
            onSubmit={(data) => updateField('itinerary', data)}
          />
        </div>

        <div className="rounded-lg border bg-white p-4">
          <div className="mb-4 font-semibold text-gray-900">Participants</div>
          <TravelParticipantsForm
            onSubmit={(data) => {
              updateField('participant_ids', data);
              return Promise.resolve();
            }}
          />
        </div>

        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {formError}
          </div>
        )}

        <div className="flex gap-3">
          <Button
            onClick={() => navigate({ to: '/travel/my' })}
            variant="outline"
          >
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button disabled={saving} onClick={handleSave}>
            {saving
              ? t('common.saving', 'Saving...')
              : t('common.save', 'Save')}
          </Button>
        </div>
      </div>
    </PageLayout>
  );
};

export default EditTravelPlanPage;
