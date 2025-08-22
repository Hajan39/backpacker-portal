import { useTranslation } from 'react-i18next';
import { useAppForm } from '../form-context';

const JobDescriptionTagsFields: React.FC = () => {
  const { t } = useTranslation();
  const form = useAppForm({
    defaultValues: {},
    onSubmit: async () => {
      // Not used, but required for useAppForm
    },
  });

  return (
    <div className="space-y-6">
      <form.AppField name="description">
        {(field) => (
          <field.Textarea
            label={t('jobs.create.fields.description', 'Job description')}
            name="description"
            placeholder={t(
              'jobs.create.placeholders.description',
              'Detailed job description, requirements and benefits...'
            )}
            required
            rows={6}
          />
        )}
      </form.AppField>
      <form.AppField name="tags">
        {(field) => (
          <field.TagsInput
            label={t('jobs.create.fields.tags', 'Tags')}
            name="tags"
            placeholder={t(
              'jobs.create.placeholders.tags',
              'Enter tag and confirm with Enter'
            )}
          />
        )}
      </form.AppField>
      <p className="mt-1 text-gray-500 text-xs">
        {t(
          'jobs.create.fields.tagsHelp',
          'Add relevant tags to help others find your job offer'
        )}
      </p>
    </div>
  );
};

export default JobDescriptionTagsFields;
