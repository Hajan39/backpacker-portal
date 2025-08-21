import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/auth/auth-context';
import { VehiclesService } from '../../../services/vehicles/vehicles-service';
import { storage } from '../../../settings/firebase';
import type { CreateVehicleData } from '../../../types/vehicles';
import { sanitizeTags, sanitizeText } from '../../../utils/sanitization';
import { Button } from '../../ui/button';
import { FormInput } from '../form-input';

// Constants for magic numbers
const MAX_PHOTOS = 5;

type CreateVehicleFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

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
    equipment: [],
    condition: 'GOOD',
    inspectionValidUntil: '',
    inspectionsNotes: '',
    visibility: 'PRIVATE',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [mainIndex, setMainIndex] = useState<number>(0);

  const updateField = (key: keyof CreateVehicleData, value: unknown) => {
    setForm((prev) => {
      let sanitizedValue = value;

      // Sanitize text fields
      if (typeof value === 'string') {
        sanitizedValue = sanitizeText(value, { maxLength: 1000 });
      }

      // Sanitize equipment array
      if (key === 'equipment' && Array.isArray(value)) {
        sanitizedValue = sanitizeTags(value);
      }

      return { ...prev, [key]: sanitizedValue } as CreateVehicleData;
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
      // Upload photos if provided (max 5)
      let photoUrls: string[] = form.photos ?? [];
      if (files.length > 0) {
        const limited = files.slice(0, MAX_PHOTOS);
        const uploaded = await Promise.all(
          limited.map(async (file) => {
            const path = `vehicles/${currentUser.uid}/${Date.now()}-${file.name}`;
            const r = ref(storage, path);
            await uploadBytes(r, file);
            return await getDownloadURL(r);
          })
        );
        // Ensure main photo first
        const main = uploaded[mainIndex] ?? uploaded[0];
        const others = uploaded.filter((u) => u !== main);
        photoUrls = [main, ...others];
      }

      await VehiclesService.createVehicle(
        { ...form, photos: photoUrls },
        currentUser
      );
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
        <FormInput
          id="vehicle-title"
          label={t('vehicles.form.title', 'Název')}
          onChange={(e) => updateField('title', e.target.value)}
          required
          value={form.title}
        />
        <FormInput
          id="vehicle-make"
          label={t('vehicles.form.make', 'Značka')}
          onChange={(e) => updateField('make', e.target.value)}
          required
          value={form.make}
        />
        <FormInput
          id="vehicle-model"
          label={t('vehicles.form.model', 'Model')}
          onChange={(e) => updateField('model', e.target.value)}
          required
          value={form.model}
        />
        <FormInput
          id="vehicle-year"
          label={t('vehicles.form.year', 'Rok')}
          onChange={(e) => updateField('year', Number(e.target.value))}
          required
          type="number"
          value={form.year}
        />
        <FormInput
          id="vehicle-mileage"
          label={t('vehicles.form.mileage', 'Kilometry')}
          onChange={(e) => updateField('mileageKm', Number(e.target.value))}
          required
          type="number"
          value={form.mileageKm}
        />
        <FormInput
          id="vehicle-location"
          label={t('vehicles.form.location', 'Lokace')}
          onChange={(e) => updateField('location', e.target.value)}
          required
          value={form.location}
        />
        <div>
          <label
            className="mb-1 block font-medium text-gray-700 text-sm"
            htmlFor="vehicle-condition"
          >
            {t('vehicles.form.condition', 'Technický stav')}
          </label>
          <select
            className="block w-full rounded-md border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500"
            id="vehicle-condition"
            onChange={(e) => updateField('condition', e.target.value)}
            value={form.condition ?? 'GOOD'}
          >
            <option value="EXCELLENT">
              {t('vehicles.condition.excellent', 'Výborný')}
            </option>
            <option value="GOOD">
              {t('vehicles.condition.good', 'Dobrý')}
            </option>
            <option value="FAIR">
              {t('vehicles.condition.fair', 'Uspokojivý')}
            </option>
            <option value="NEEDS_ATTENTION">
              {t('vehicles.condition.needsAttention', 'Vyžaduje pozornost')}
            </option>
          </select>
        </div>
        <FormInput
          id="vehicle-stk"
          label={t('vehicles.form.inspectionValidUntil', 'STK platná do')}
          onChange={(e) => updateField('inspectionValidUntil', e.target.value)}
          placeholder="YYYY-MM-DD"
          type="date"
          value={form.inspectionValidUntil ?? ''}
        />
      </div>
      <div>
        <label
          className="mb-1 block font-medium text-gray-700 text-sm"
          htmlFor="vehicle-photos"
        >
          {t('vehicles.form.photos', 'Fotky vozidla (max 5)')}
        </label>
        <input
          accept="image/*"
          className="block w-full text-gray-600 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-primary-600 file:px-3 file:py-2 file:text-white hover:file:bg-primary-700"
          id="vehicle-photos"
          multiple
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          type="file"
        />
        {files.length > 0 && (
          <div className="mt-3">
            <div className="mb-2 text-gray-600 text-sm">
              {t('vehicles.form.mainPhoto', 'Vyberte hlavní fotku')}:
            </div>
            <div className="flex flex-wrap gap-3">
              {files.slice(0, MAX_PHOTOS).map((f, idx) => {
                const url = URL.createObjectURL(f);
                return (
                  <button
                    className={`relative rounded-md ring-2 ${mainIndex === idx ? 'ring-primary-500' : 'ring-transparent'}`}
                    key={`${f.name}-${idx}`}
                    onClick={() => setMainIndex(idx)}
                    title={f.name}
                    type="button"
                  >
                    <img
                      alt={f.name}
                      className="h-20 w-28 rounded object-cover"
                      height={80}
                      src={url}
                      width={112}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div>
        <label
          className="mb-1 block font-medium text-gray-700 text-sm"
          htmlFor="vehicle-equipment"
        >
          {t('vehicles.form.equipment', 'Vybavení (potvrďte Enterem)')}
        </label>
        <input
          className="w-full rounded-md border border-primary-300 px-3 py-2 shadow-sm hover:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
          id="vehicle-equipment"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const value = (e.target as HTMLInputElement).value.trim();
              if (value && !form.equipment?.includes(value)) {
                updateField('equipment', [...(form.equipment ?? []), value]);
                (e.target as HTMLInputElement).value = '';
              }
            }
          }}
          placeholder={t(
            'vehicles.form.equipmentPlaceholder',
            'např. klimatizace, markýza, solární panel'
          )}
          type="text"
        />
        {form.equipment && form.equipment.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {form.equipment.map((eq) => (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2 py-1 text-primary-800 text-xs"
                key={eq}
              >
                {eq}
                <button
                  className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary-200 text-primary-800 hover:bg-primary-300"
                  onClick={() =>
                    updateField(
                      'equipment',
                      (form.equipment ?? []).filter((x) => x !== eq)
                    )
                  }
                  type="button"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
      <div>
        <label
          className="mb-1 block font-medium text-primary-800 text-sm"
          htmlFor="vehicle-inspectionsNotes"
        >
          {t(
            'vehicles.form.inspectionsNotes',
            'Poznámky k prohlídkám / servisu'
          )}
        </label>
        <textarea
          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          id="vehicle-inspectionsNotes"
          onChange={(e) => updateField('inspectionsNotes', e.target.value)}
          rows={3}
          value={form.inspectionsNotes ?? ''}
        />
      </div>
      <div>
        <label
          className="mb-1 block font-medium text-primary-800 text-sm"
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
