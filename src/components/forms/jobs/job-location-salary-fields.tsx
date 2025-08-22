import { useTranslation } from 'react-i18next';
import { useAppForm } from '../form-context';

const JobLocationSalaryFields: React.FC = () => {
  const { t } = useTranslation();
  const form = useAppForm({
    defaultValues: {},
    onSubmit: async () => {
      // Not used, but required for useAppForm
    },
  });

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <form.AppField name="location">
        {(field) => (
          <field.TextField
            label={t('jobs.create.fields.location', 'Location')}
            name="location"
            placeholder={t(
              'jobs.create.placeholders.location',
              'e.g. Prague, Czech Republic'
            )}
            required
          />
        )}
      </form.AppField>
      <form.AppField name="salary">
        {(field) => (
          <field.TextField
            label={t('jobs.create.fields.salary', 'Salary')}
            name="salary"
            placeholder={t(
              'jobs.create.placeholders.salary',
              'e.g. €1,200/month'
            )}
            required
          />
        )}
      </form.AppField>
    </div>
  );
};

export default JobLocationSalaryFields;
