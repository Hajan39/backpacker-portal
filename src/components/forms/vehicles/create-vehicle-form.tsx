import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/auth/auth-context';
import { VehiclesService } from '../../../services/vehicles/vehicles-service';
import type { CreateVehicleData } from '../../../types/vehicles';
import { Button, Input } from '../../ui';

interface CreateVehicleFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

const CreateVehicleForm: React.FC<CreateVehicleFormProps> = ({
  onSuccess,
  onCancel,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [form, setForm] = useState<CreateVehicleData>({
    title: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    mileageKm: 0,
    description: '',
    location: '',
    photos: [],
    visibility: 'PRIVATE',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateField = (key: keyof CreateVehicleData, value: unknown) => {
    setForm((prev) => {
      return { ...prev, [key]: value } as CreateVehicleData;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await VehiclesService.createVehicle(form, currentUser);
      onSuccess?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      className="space-y-4 rounded-lg border border-gray-100 bg-white p-6 shadow-sm"
      onSubmit={handleSubmit}
    >
      <h2 className="font-semibold text-xl">
        {t('vehicles.create.title', 'Přidat vozidlo')}
      </h2>
      {error && (
        <div className="rounded border border-danger-200 bg-danger-50 p-3 text-danger-700 text-sm">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input
          id="vehicle-title"
          label={t('vehicles.form.title', 'Název')}
          onChange={(e) => updateField('title', e.target.value)}
          required
          value={form.title}
        />
        <Input
          id="vehicle-make"
          label={t('vehicles.form.make', 'Značka')}
          onChange={(e) => updateField('make', e.target.value)}
          required
          value={form.make}
        />
        <Input
          id="vehicle-model"
          label={t('vehicles.form.model', 'Model')}
          onChange={(e) => updateField('model', e.target.value)}
          required
          value={form.model}
        />
        <Input
          id="vehicle-year"
          label={t('vehicles.form.year', 'Rok')}
          onChange={(e) => updateField('year', Number(e.target.value))}
          required
          type="number"
          value={form.year}
        />
        <Input
          id="vehicle-mileage"
          label={t('vehicles.form.mileage', 'Kilometry')}
          onChange={(e) => updateField('mileageKm', Number(e.target.value))}
          required
          type="number"
          value={form.mileageKm}
        />
        <Input
          id="vehicle-location"
          label={t('vehicles.form.location', 'Lokace')}
          onChange={(e) => updateField('location', e.target.value)}
          required
          value={form.location}
        />
      </div>
      <div>
        <label
          className="mb-1 block font-medium text-gray-700 text-sm"
          htmlFor="vehicle-description"
        >
          {t('vehicles.form.description', 'Popis')}
        </label>
        <textarea
          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          id="vehicle-description"
          onChange={(e) => updateField('description', e.target.value)}
          rows={4}
          value={form.description}
        />
      </div>
      <div className="flex items-center gap-3">
        <Button
          disabled={loading}
          onClick={onCancel}
          type="button"
          variant="outline"
        >
          {t('common.cancel', 'Zrušit')}
        </Button>
        <Button disabled={loading} type="submit">
          {loading
            ? t('common.saving', 'Ukládám...')
            : t('common.save', 'Uložit')}
        </Button>
      </div>
    </form>
  );
};

export default CreateVehicleForm;
