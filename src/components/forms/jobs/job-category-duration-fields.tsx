import type React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  category: string;
  duration: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  errors: { category?: string; duration?: string };
}

const JobCategoryDurationFields: React.FC<Props> = ({
  category,
  duration,
  onChange,
  errors,
}) => {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div>
        <label
          className="mb-2 block font-medium text-gray-700 text-sm"
          htmlFor="category"
        >
          {t('jobs.create.fields.category', 'Kategorie')} *
        </label>
        <select
          className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${errors.category ? 'border-danger-500' : 'border-gray-300'}`}
          id="category"
          name="category"
          onChange={onChange}
          value={category}
        >
          <option value="">
            {t('jobs.create.placeholders.category', 'Vyberte kategorii')}
          </option>
          <option value="hospitality">Hospitality</option>
          <option value="agriculture">Agriculture</option>
          <option value="tourism">Tourism</option>
          <option value="retail">Retail</option>
          <option value="construction">Construction</option>
          <option value="healthcare">Healthcare</option>
        </select>
        {errors.category && (
          <p className="mt-1 text-danger-600 text-sm">{errors.category}</p>
        )}
      </div>
      <div>
        <label
          className="mb-2 block font-medium text-gray-700 text-sm"
          htmlFor="duration"
        >
          {t('jobs.create.fields.duration', 'Délka trvání')} *
        </label>
        <select
          className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${errors.duration ? 'border-danger-500' : 'border-gray-300'}`}
          id="duration"
          name="duration"
          onChange={onChange}
          value={duration}
        >
          <option value="">
            {t('jobs.create.placeholders.duration', 'Vyberte délku trvání')}
          </option>
          <option value="1-3 months">1-3 měsíce</option>
          <option value="3-6 months">3-6 měsíců</option>
          <option value="6+ months">6+ měsíců</option>
          <option value="permanent">Trvalá pozice</option>
        </select>
        {errors.duration && (
          <p className="mt-1 text-danger-600 text-sm">{errors.duration}</p>
        )}
      </div>
    </div>
  );
};

export default JobCategoryDurationFields;
