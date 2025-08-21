import { useNavigate } from '@tanstack/react-router';
import type { User } from 'firebase/auth';
import { useState } from 'react';
import { TravelService } from '../../../services/travel/travel-service';
import type { TravelPlan } from '../../../types/travel';
import { Button } from '../../ui/button';
import TagsInput from '../../ui/tags-input';
import { FormInput } from '../form-input';

type CreateTravelPlanFormProps = {
  currentUser: User;
  onPlanCreated: (plan: TravelPlan) => void;
};

export const CreateTravelPlanForm: React.FC<CreateTravelPlanFormProps> = ({
  currentUser,
  onPlanCreated,
}) => {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [destinations, setDestinations] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await TravelService.createPlan(
        {
          title: title.trim(),
          destinations,
          startDate,
          endDate,
          notes,
          visibility: 'PRIVATE',
        },
        currentUser
      );

      onPlanCreated(created);

      // Reset form
      setTitle('');
      setDestinations([]);
      setStartDate('');
      setEndDate('');
      setNotes('');

      // Navigate to the created plan
      navigate({
        to: '/travel/$planId',
        params: { planId: created.id },
      });
    } catch (error) {
      console.error('Failed to create travel plan:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <FormInput
        disabled={isSubmitting}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Trip title"
        value={title}
      />
      <FormInput
        disabled={isSubmitting}
        onChange={(e) => setStartDate(e.target.value)}
        type="date"
        value={startDate}
      />
      <FormInput
        disabled={isSubmitting}
        onChange={(e) => setEndDate(e.target.value)}
        type="date"
        value={endDate}
      />
      <TagsInput
        disabled={isSubmitting}
        onChange={setDestinations}
        placeholder="Add destination and press Enter"
        value={destinations}
      />
      <FormInput
        disabled={isSubmitting}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Notes"
        value={notes}
      />
      <Button disabled={isSubmitting || !title.trim()} onClick={handleSubmit}>
        {isSubmitting ? 'Creating...' : 'Create'}
      </Button>
    </div>
  );
};
