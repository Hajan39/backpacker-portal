import type React from 'react';
import { useTranslation } from 'react-i18next';
import type { UpdateVehicleData } from '../../types/vehicles';
import { FormInput } from '../forms/form-input';

type VehicleFormFieldsProps = {
  form: UpdateVehicleData;
  onFieldChange: (key: keyof UpdateVehicleData, value: unknown) => void;
};

const VehicleFormFields: React.FC<VehicleFormFieldsProps> = ({
  form,
  onFieldChange,
}) => {
  const { t } = useTranslation();

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormInput
          id="title"
          label={t('vehicles.form.title', 'Title')}
          onChange={(e) => onFieldChange('title', e.target.value)}
          placeholder="Vehicle title"
          value={form.title || ''}
        />
        <FormInput
          id="make"
          label={t('vehicles.form.make', 'Make')}
          onChange={(e) => onFieldChange('make', e.target.value)}
          placeholder="Vehicle make"
          value={form.make || ''}
        />
        <FormInput
          id="model"
          label={t('vehicles.form.model', 'Model')}
          onChange={(e) => onFieldChange('model', e.target.value)}
          placeholder="Vehicle model"
          value={form.model || ''}
        />
        <FormInput
          id="year"
          label={t('vehicles.form.year', 'Year')}
          onChange={(e) => onFieldChange('year', Number(e.target.value))}
          placeholder="Year"
          type="number"
          value={form.year || new Date().getFullYear()}
        />
        <FormInput
          id="mileage"
          label={t('vehicles.form.mileage', 'Mileage')}
          onChange={(e) => onFieldChange('mileageKm', Number(e.target.value))}
          placeholder="Mileage in km"
          type="number"
          value={form.mileageKm || 0}
        />
        <FormInput
          id="location"
          label={t('vehicles.form.location', 'Location')}
          onChange={(e) => onFieldChange('location', e.target.value)}
          placeholder="Vehicle location"
          value={form.location || ''}
        />
        <div>
          <label
            className="mb-1 block font-medium text-primary-800 text-sm"
            htmlFor="condition"
          >
            {t('vehicles.form.condition', 'Technical condition')}
          </label>
          <select
            className="block w-full rounded-md border-primary-300 px-3 py-2 shadow-sm hover:border-primary-400 focus:border-primary-500 focus:ring-primary-500"
            id="condition"
            onChange={(e) => onFieldChange('condition', e.target.value)}
            value={form.condition ?? 'GOOD'}
          >
            <option value="EXCELLENT">
              {t('vehicles.condition.excellent', 'Excellent')}
            </option>
            <option value="GOOD">{t('vehicles.condition.good', 'Good')}</option>
            <option value="FAIR">{t('vehicles.condition.fair', 'Fair')}</option>
            <option value="NEEDS_ATTENTION">
              {t('vehicles.condition.needsAttention', 'Needs attention')}
            </option>
          </select>
        </div>
        <FormInput
          id="inspectionValidUntil"
          label={t(
            'vehicles.form.inspectionValidUntil',
            'Inspection valid until'
          )}
          onChange={(e) =>
            onFieldChange('inspectionValidUntil', e.target.value)
          }
          type="date"
          value={form.inspectionValidUntil ?? ''}
        />
      </div>
      <div>
        <label
          className="mb-1 block font-medium text-gray-700 text-sm"
          htmlFor="inspectionsNotes"
        >
          {t('vehicles.form.inspectionsNotes', 'Inspection/service notes')}
        </label>
        <textarea
          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          id="inspectionsNotes"
          onChange={(e) => onFieldChange('inspectionsNotes', e.target.value)}
          rows={3}
          value={form.inspectionsNotes ?? ''}
        />
      </div>
      <div>
        <label
          className="mb-1 block font-medium text-gray-700 text-sm"
          htmlFor="description"
        >
          {t('vehicles.form.description', 'Description')}
        </label>
        <textarea
          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          id="description"
          onChange={(e) => onFieldChange('description', e.target.value)}
          rows={4}
          value={form.description || ''}
        />
      </div>
    </>
  );
};

export default VehicleFormFields;
