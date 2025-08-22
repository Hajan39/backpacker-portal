import { useAuth } from '@contexts/auth/auth-context';
import { VehiclesService } from '@services/vehicles/vehicles-service';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { storage } from '@/settings/firebase';
import type { CreateVehicleData } from '@/types/vehicles';
import { useAppForm } from '../form-context';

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);

  const form = useAppForm({
    defaultValues: {
      title: '',
      make: '',
      model: '',
      year: new Date().getFullYear(),
      mileageKm: 0,
      description: '',
      location: '',
      photos: [],
      equipment: [],
      condition: 'GOOD' as const,
      inspectionValidUntil: '',
      inspectionsNotes: '',
      visibility: 'PRIVATE' as const,
    } as CreateVehicleData,
    onSubmit: async ({ value }) => {
      await handleSubmit(value);
    },
  });

  const handleSubmit = async (value: CreateVehicleData) => {
    if (!currentUser) {
      setError(t('common.notLoggedIn'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // Upload photos if provided (max 5)
      let photoUrls: string[] = [];
      if (files.length > 0) {
        const limited = files.slice(0, MAX_PHOTOS);
        const uploaded = await Promise.all(
          limited.map(async (file: File) => {
            const path = `vehicles/${currentUser.uid}/${Date.now()}-${file.name}`;
            const r = ref(storage, path);
            await uploadBytes(r, file);
            return await getDownloadURL(r);
          })
        );
        photoUrls = uploaded;
      }

      await VehiclesService.createVehicle(
        { ...value, photos: photoUrls },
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
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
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
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.title', 'Název')}
              name="title"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="make">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.make', 'Značka')}
              name="make"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="model">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.model', 'Model')}
              name="model"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="year">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.year', 'Rok')}
              name="year"
              required
              type="number"
            />
          )}
        </form.AppField>
        <form.AppField name="mileageKm">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.mileage', 'Kilometry')}
              name="mileageKm"
              required
              type="number"
            />
          )}
        </form.AppField>
        <form.AppField name="location">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.location', 'Lokace')}
              name="location"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="condition">
          {(field) => (
            <field.Select
              label={t('vehicles.form.condition', 'Technický stav')}
              name="condition"
              options={[
                {
                  value: 'EXCELLENT',
                  label: t('vehicles.condition.excellent', 'Výborný'),
                },
                { value: 'GOOD', label: t('vehicles.condition.good', 'Dobrý') },
                {
                  value: 'FAIR',
                  label: t('vehicles.condition.fair', 'Uspokojivý'),
                },
                {
                  value: 'NEEDS_ATTENTION',
                  label: t(
                    'vehicles.condition.needsAttention',
                    'Vyžaduje pozornost'
                  ),
                },
              ]}
            />
          )}
        </form.AppField>
        <form.AppField name="inspectionValidUntil">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.inspectionValidUntil', 'STK platná do')}
              name="inspectionValidUntil"
              placeholder="YYYY-MM-DD"
              type="date"
            />
          )}
        </form.AppField>
      </div>
      <form.AppField name="photos">
        {(field) => (
          <field.ImagesUpload
            accept="image/*"
            label={t('vehicles.form.photos', 'Fotky vozidla (max 5)')}
            maxFiles={MAX_PHOTOS}
            name="photos"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
        )}
      </form.AppField>
      <form.AppField name="equipment">
        {(field) => (
          <field.TagsInput
            label={t('vehicles.form.equipment', 'Vybavení (potvrďte Enterem)')}
            name="equipment"
            placeholder={t(
              'vehicles.form.equipmentPlaceholder',
              'např. klimatizace, markýza, solární panel'
            )}
          />
        )}
      </form.AppField>
      <form.AppField name="inspectionsNotes">
        {(field) => (
          <field.Textarea
            label={t(
              'vehicles.form.inspectionsNotes',
              'Poznámky k prohlídkám / servisu'
            )}
            name="inspectionsNotes"
            rows={3}
          />
        )}
      </form.AppField>
      <form.AppField name="description">
        {(field) => (
          <field.Textarea
            label={t('vehicles.form.description', 'Popis')}
            name="description"
            rows={4}
          />
        )}
      </form.AppField>
      <div className="flex items-center gap-3">
        {onCancel && (
          <form.CancelButton onClick={onCancel}>
            {t('common.cancel', 'Zrušit')}
          </form.CancelButton>
        )}
        <form.SubmitButton loading={loading}>
          {loading
            ? t('common.saving', 'Ukládám...')
            : t('common.save', 'Uložit')}
        </form.SubmitButton>
      </div>
    </form>
  );
};

export default CreateVehicleForm;
