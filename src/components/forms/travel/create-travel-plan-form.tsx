import { TravelService } from '@services/travel/travel-service';
import { useNavigate } from '@tanstack/react-router';
import type { User } from 'firebase/auth';
import type { TravelPlan } from '@/types/travel';
import { useAppForm } from '../form-context';

type CreateTravelPlanFormProps = {
  currentUser: User;
  onPlanCreated: (plan: TravelPlan) => void;
};

export const CreateTravelPlanForm: React.FC<CreateTravelPlanFormProps> = ({
  currentUser,
  onPlanCreated,
}) => {
  const navigate = useNavigate();

  const form = useAppForm({
    defaultValues: {
      title: '',
      destinations: [] as string[],
      startDate: '',
      endDate: '',
      notes: '',
      visibility: 'PRIVATE' as const,
    },
    onSubmit: async ({ value }) => {
      if (!value.title.trim()) {
        return;
      }

      try {
        const created = await TravelService.createPlan(
          {
            title: value.title.trim(),
            destinations: value.destinations,
            startDate: value.startDate,
            endDate: value.endDate,
            notes: value.notes,
            visibility: value.visibility,
          },
          currentUser
        );

        onPlanCreated(created);

        // Navigate to the created plan
        navigate({
          to: '/travel/$planId',
          params: { planId: created.id },
        });
      } catch (error) {
        console.error('Failed to create travel plan:', error);
      }
    },
  });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              label="Trip title"
              name="title"
              placeholder="Trip title"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="startDate">
          {(field) => (
            <field.TextField
              label="Start date"
              name="startDate"
              required
              type="date"
            />
          )}
        </form.AppField>
        <form.AppField name="endDate">
          {(field) => (
            <field.TextField
              label="End date"
              name="endDate"
              required
              type="date"
            />
          )}
        </form.AppField>
        <form.AppField name="destinations">
          {(field) => (
            <field.TagsInput
              label="Destinations"
              name="destinations"
              placeholder="Add destination and press Enter"
            />
          )}
        </form.AppField>
      </div>
      <form.AppField name="notes">
        {(field) => (
          <field.Textarea
            label="Notes"
            name="notes"
            placeholder="Notes"
            rows={3}
          />
        )}
      </form.AppField>
      <div className="flex justify-end">
        <form.SubmitButton>Create</form.SubmitButton>
      </div>
    </form>
  );
};
