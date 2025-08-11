import { useNavigate, useParams } from '@tanstack/react-router';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { VehiclesService } from '../../services/vehicles/vehicles-service';
import type { UpdateVehicleData, Vehicle } from '../../types/vehicles';
import { Button, Input } from '../ui';

const EditVehiclePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const params = useParams({ from: '/vehicles/$vehicleId/edit' });
  const vehicleId = params.vehicleId as string;

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<UpdateVehicleData>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const data = await VehiclesService.getVehicleById(vehicleId);
      setVehicle(data);
      if (data) {
        setForm({
          title: data.title,
          make: data.make,
          model: data.model,
          year: data.year,
          mileageKm: data.mileageKm,
          description: data.description,
          location: data.location,
          visibility: data.visibility,
        });
      }
      setLoading(false);
    };
    load();
  }, [vehicleId]);

  const updateField = (key: keyof UpdateVehicleData, value: unknown) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await VehiclesService.updateVehicle(vehicleId, form, currentUser);
      navigate({ to: '/vehicles/my' });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
            <span className="ml-3 text-gray-600">
              {t('common.loading', 'Načítání...')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-lg border bg-white p-6 text-gray-700">
            {t('vehicles.edit.notFound', 'Vozidlo nebylo nalezeno.')}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <form
          className="space-y-4 rounded-lg bg-white p-6 shadow"
          onSubmit={handleSave}
        >
          <h1 className="font-semibold text-xl">
            {t('vehicles.edit.title', 'Upravit vozidlo')}
          </h1>
          {error && (
            <div className="rounded border border-danger-200 bg-danger-50 p-3 text-danger-700 text-sm">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              id="title"
              label={t('vehicles.form.title', 'Název')}
              onChange={(e) => updateField('title', e.target.value)}
              required
              value={form.title || ''}
            />
            <Input
              id="make"
              label={t('vehicles.form.make', 'Značka')}
              onChange={(e) => updateField('make', e.target.value)}
              required
              value={form.make || ''}
            />
            <Input
              id="model"
              label={t('vehicles.form.model', 'Model')}
              onChange={(e) => updateField('model', e.target.value)}
              required
              value={form.model || ''}
            />
            <Input
              id="year"
              label={t('vehicles.form.year', 'Rok')}
              onChange={(e) => updateField('year', Number(e.target.value))}
              required
              type="number"
              value={form.year || new Date().getFullYear()}
            />
            <Input
              id="mileage"
              label={t('vehicles.form.mileage', 'Kilometry')}
              onChange={(e) => updateField('mileageKm', Number(e.target.value))}
              required
              type="number"
              value={form.mileageKm || 0}
            />
            <Input
              id="location"
              label={t('vehicles.form.location', 'Lokace')}
              onChange={(e) => updateField('location', e.target.value)}
              required
              value={form.location || ''}
            />
          </div>
          <div>
            <label
              className="mb-1 block font-medium text-gray-700 text-sm"
              htmlFor="description"
            >
              {t('vehicles.form.description', 'Popis')}
            </label>
            <textarea
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              id="description"
              onChange={(e) => updateField('description', e.target.value)}
              rows={4}
              value={form.description || ''}
            />
          </div>
          <div className="flex items-center gap-3">
            <Button
              disabled={saving}
              onClick={() => navigate({ to: '/vehicles/my' })}
              type="button"
              variant="secondary"
            >
              {t('common.cancel', 'Zrušit')}
            </Button>
            <Button disabled={saving} type="submit">
              {saving
                ? t('common.saving', 'Ukládám...')
                : t('common.save', 'Uložit')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditVehiclePage;
