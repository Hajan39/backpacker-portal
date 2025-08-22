import type React from 'react';
import { useTranslation } from 'react-i18next';
import type { UpdateVehicleData } from '@/types/vehicles';
import { useAppForm } from '../forms/form-context';

type VehicleFormFieldsProps = {
  form: UpdateVehicleData;
  onFieldChange: (key: keyof UpdateVehicleData, value: unknown) => void;
};

const VehicleFormFields: React.FC<VehicleFormFieldsProps> = ({
  form,
  onFieldChange,
}) => {
  const { t } = useTranslation();

  const formContext = useAppForm({
    defaultValues: form,
    onSubmit: () => {
      // This form is for display only, not submission
    },
  });

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <formContext.AppField name="title">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.title', 'Title')}
              name="title"
              onChange={(e) => onFieldChange('title', e.target.value)}
              placeholder="Vehicle title"
              required
              value={form.title || ''}
            />
          )}
        </formContext.AppField>
        <formContext.AppField name="make">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.make', 'Make')}
              name="make"
              onChange={(e) => onFieldChange('make', e.target.value)}
              placeholder="Vehicle make"
              required
              value={form.make || ''}
            />
          )}
        </formContext.AppField>
        <formContext.AppField name="model">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.model', 'Model')}
              name="model"
              onChange={(e) => onFieldChange('model', e.target.value)}
              placeholder="Vehicle model"
              required
              value={form.model || ''}
            />
          )}
        </formContext.AppField>
        <formContext.AppField name="year">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.year', 'Year')}
              name="year"
              onChange={(e) => onFieldChange('year', Number(e.target.value))}
              placeholder="Year"
              required
              type="number"
              value={form.year || new Date().getFullYear()}
            />
          )}
        </formContext.AppField>
        <formContext.AppField name="mileageKm">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.mileage', 'Mileage')}
              name="mileageKm"
              onChange={(e) =>
                onFieldChange('mileageKm', Number(e.target.value))
              }
              placeholder="Mileage in km"
              required
              type="number"
              value={form.mileageKm || 0}
            />
          )}
        </formContext.AppField>
        <formContext.AppField name="location">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.location', 'Location')}
              name="location"
              onChange={(e) => onFieldChange('location', e.target.value)}
              placeholder="Vehicle location"
              required
              value={form.location || ''}
            />
          )}
        </formContext.AppField>
        <formContext.AppField name="condition">
          {(field) => (
            <field.Select
              label={t('vehicles.form.condition', 'Technical condition')}
              name="condition"
              onChange={(e) => onFieldChange('condition', e.target.value)}
              options={[
                {
                  value: 'EXCELLENT',
                  label: t('vehicles.condition.excellent', 'Excellent'),
                },
                { value: 'GOOD', label: t('vehicles.condition.good', 'Good') },
                { value: 'FAIR', label: t('vehicles.condition.fair', 'Fair') },
                {
                  value: 'NEEDS_ATTENTION',
                  label: t(
                    'vehicles.condition.needsAttention',
                    'Needs attention'
                  ),
                },
              ]}
              value={form.condition ?? 'GOOD'}
            />
          )}
        </formContext.AppField>
        <formContext.AppField name="inspectionValidUntil">
          {(field) => (
            <field.TextField
              label={t(
                'vehicles.form.inspectionValidUntil',
                'Inspection valid until'
              )}
              name="inspectionValidUntil"
              onChange={(e) =>
                onFieldChange('inspectionValidUntil', e.target.value)
              }
              type="date"
              value={form.inspectionValidUntil ?? ''}
            />
          )}
        </formContext.AppField>
      </div>
      <formContext.AppField name="inspectionsNotes">
        {(field) => (
          <field.Textarea
            label={t(
              'vehicles.form.inspectionsNotes',
              'Inspection/service notes'
            )}
            name="inspectionsNotes"
            onChange={(e) => onFieldChange('inspectionsNotes', e.target.value)}
            rows={3}
            value={form.inspectionsNotes ?? ''}
          />
        )}
      </formContext.AppField>
      <formContext.AppField name="description">
        {(field) => (
          <field.Textarea
            label={t('vehicles.form.description', 'Description')}
            name="description"
            onChange={(e) => onFieldChange('description', e.target.value)}
            rows={4}
            value={form.description || ''}
          />
        )}
      </formContext.AppField>
    </>
  );
};

export default VehicleFormFields;
