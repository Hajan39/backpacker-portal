import { useTranslation } from 'react-i18next';
import { useAppForm } from '../form-context';

type TravelParticipantsFormProps = {
  onSubmit: (participantId: string) => Promise<void>;
  loading?: boolean;
};

const TravelParticipantsForm: React.FC<TravelParticipantsFormProps> = ({
  onSubmit,
  loading = false,
}) => {
  const { t } = useTranslation();

  const form = useAppForm({
    defaultValues: { participantId: '' },
    onSubmit: async ({ value }) => {
      await onSubmit(value.participantId);
      // Reset form after successful submission
      form.reset();
    },
  });

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="participantId">
        {(field) => (
          <field.TextField
            label={t('travel.participants.userId', 'User ID')}
            name="participantId"
            placeholder={t(
              'travel.participants.placeholder',
              'Enter user UID to invite'
            )}
            required
          />
        )}
      </form.AppField>
      <form.SubmitButton
        disabled={form.state.values.participantId.trim() === ''}
        loading={loading}
      >
        {loading ? t('common.adding', 'Adding...') : t('common.add', 'Add')}
      </form.SubmitButton>
    </form>
  );
};

export default TravelParticipantsForm;
