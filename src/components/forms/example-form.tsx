import { useTranslation } from 'react-i18next';
import { useAppForm } from './form-context';

type ExampleFormData = {
  first_name: string;
  last_name: string;
  email: string;
  message: string;
  newsletter: boolean;
  category: string;
};

type ExampleFormProps = {
  onSubmit: (data: ExampleFormData) => Promise<void>;
  onCancel?: () => void;
  initialData?: Partial<ExampleFormData>;
};

const ExampleForm: React.FC<ExampleFormProps> = ({
  onSubmit,
  onCancel,
  initialData = {},
}) => {
  const { t } = useTranslation();

  const form = useAppForm({
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      message: '',
      newsletter: false,
      category: '',
      ...initialData,
    },
    onSubmit: async ({ value }) => {
      await onSubmit(value);
    },
  });

  const categoryOptions = [
    { value: '', label: t('common.select', 'Select...') },
    { value: 'general', label: t('common.general', 'General') },
    { value: 'support', label: t('common.support', 'Support') },
    { value: 'feedback', label: t('common.feedback', 'Feedback') },
  ];

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <form.AppField name="first_name">
          {(field) => (
            <field.TextField
              label={t('common.first_name', 'First Name')}
              name="first_name"
              placeholder={t(
                'common.firstNamePlaceholder',
                'Enter your first name'
              )}
              required
            />
          )}
        </form.AppField>

        <form.AppField name="last_name">
          {(field) => (
            <field.TextField
              label={t('common.last_name', 'Last Name')}
              name="last_name"
              placeholder={t(
                'common.lastNamePlaceholder',
                'Enter your last name'
              )}
              required
            />
          )}
        </form.AppField>
      </div>

      <form.AppField name="email">
        {(field) => (
          <field.TextField
            label={t('common.email', 'Email')}
            name="email"
            placeholder={t('common.emailPlaceholder', 'Enter your email')}
            required
            type="email"
          />
        )}
      </form.AppField>

      <form.AppField name="category">
        {(field) => (
          <field.Select
            label={t('common.category', 'Category')}
            name="category"
            options={categoryOptions}
            required
          />
        )}
      </form.AppField>

      <form.AppField name="message">
        {(field) => (
          <field.Textarea
            label={t('common.message', 'Message')}
            name="message"
            placeholder={t('common.messagePlaceholder', 'Enter your message')}
            required
            rows={4}
          />
        )}
      </form.AppField>

      <form.AppField name="newsletter">
        {(field) => (
          <field.Checkbox
            label={t('common.newsletter', 'Subscribe to newsletter')}
            name="newsletter"
          />
        )}
      </form.AppField>

      <div className="flex gap-2">
        <form.SubmitButton>{t('common.submit', 'Submit')}</form.SubmitButton>
        {onCancel && (
          <form.CancelButton onClick={onCancel}>
            {t('common.cancel', 'Cancel')}
          </form.CancelButton>
        )}
      </div>
    </form>
  );
};

export default ExampleForm;
