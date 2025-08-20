import type React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  location: string;
  salary: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  errors: { location?: string; salary?: string };
}

const JobLocationSalaryFields: React.FC<Props> = ({
  location,
  salary,
  onChange,
  errors,
}) => {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div>
        <label
          className="mb-2 block font-medium text-gray-700 text-sm"
          htmlFor="location"
        >
          {t('jobs.create.fields.location', 'Location')} *
        </label>
        <input
          className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${errors.location ? 'border-danger-500' : 'border-gray-300'}`}
          id="location"
          name="location"
          onChange={onChange}
          placeholder={t(
            'jobs.create.placeholders.location',
            'e.g. Prague, Czech Republic'
          )}
          type="text"
          value={location}
        />
        {errors.location && (
          <p className="mt-1 text-danger-600 text-sm">{errors.location}</p>
        )}
      </div>
      <div>
        <label
          className="mb-2 block font-medium text-gray-700 text-sm"
          htmlFor="salary"
        >
          {t('jobs.create.fields.salary', 'Salary')} *
        </label>
        <input
          className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${errors.salary ? 'border-danger-500' : 'border-gray-300'}`}
          id="salary"
          name="salary"
          onChange={onChange}
          placeholder={t(
            'jobs.create.placeholders.salary',
            'e.g. €1,200/month'
          )}
          type="text"
          value={salary}
        />
        {errors.salary && (
          <p className="mt-1 text-danger-600 text-sm">{errors.salary}</p>
        )}
      </div>
    </div>
  );
};

export default JobLocationSalaryFields;
