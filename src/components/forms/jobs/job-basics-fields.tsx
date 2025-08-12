import type React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  title: string;
  company: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  errors: { title?: string; company?: string };
}

const JobBasicsFields: React.FC<Props> = ({
  title,
  company,
  onChange,
  errors,
}) => {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div>
        <label
          className="mb-2 block font-medium text-gray-700 text-sm"
          htmlFor="title"
        >
          {t('jobs.create.fields.title', 'Název pozice')} *
        </label>
        <input
          className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${errors.title ? 'border-danger-500' : 'border-gray-300'}`}
          id="title"
          name="title"
          onChange={onChange}
          placeholder={t(
            'jobs.create.placeholders.title',
            'např. Hotel Receptionist'
          )}
          type="text"
          value={title}
        />
        {errors.title && (
          <p className="mt-1 text-danger-600 text-sm">{errors.title}</p>
        )}
      </div>
      <div>
        <label
          className="mb-2 block font-medium text-gray-700 text-sm"
          htmlFor="company"
        >
          {t('jobs.create.fields.company', 'Název společnosti')} *
        </label>
        <input
          className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${errors.company ? 'border-danger-500' : 'border-gray-300'}`}
          id="company"
          name="company"
          onChange={onChange}
          placeholder={t(
            'jobs.create.placeholders.company',
            'např. Hotel Prague'
          )}
          type="text"
          value={company}
        />
        {errors.company && (
          <p className="mt-1 text-danger-600 text-sm">{errors.company}</p>
        )}
      </div>
    </div>
  );
};

export default JobBasicsFields;
