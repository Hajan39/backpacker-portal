import { useAuth } from '@contexts/auth/auth-context';
import { VehiclesService } from '@services/vehicles/vehicles-service';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import FileUpload from '@/components/common/file-upload';
import type { UploadedFile } from '@/types/file-upload';
import type { CreateVehicleData } from '@/types/vehicles';
import { useAppForm } from '../form-context';

// Constants for magic numbers
const MAX_PHOTOS = 8; // Zvýšeno podle VEHICLE_IMAGE_UPLOAD_CONFIG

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
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);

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
      setError(t('auth.notLoggedIn'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // Upload photos if provided (max 8)
      let photoUrls: string[] = [];
      if (uploadedFiles.length > 0) {
        const limited = uploadedFiles.slice(0, MAX_PHOTOS);
        photoUrls = limited.map((file: UploadedFile) => file.url);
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
      <h2 className="font-semibold text-xl">{t('vehicles.create.title')}</h2>
      {error && (
        <div className="rounded border border-danger-200 bg-danger-50 p-3 text-danger-700 text-sm">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.title')}
              name="title"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="make">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.make')}
              name="make"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="model">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.model')}
              name="model"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="year">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.year')}
              name="year"
              required
              type="number"
            />
          )}
        </form.AppField>
        <form.AppField name="mileageKm">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.mileage')}
              name="mileageKm"
              required
              type="number"
            />
          )}
        </form.AppField>
        <form.AppField name="location">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.location')}
              name="location"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="condition">
          {(field) => (
            <field.Select
              label={t('vehicles.form.condition')}
              name="condition"
              options={[
                {
                  value: 'EXCELLENT',
                  label: t('vehicles.condition.excellent'),
                },
                { value: 'GOOD', label: t('vehicles.condition.good') },
                {
                  value: 'FAIR',
                  label: t('vehicles.condition.fair'),
                },
                {
                  value: 'NEEDS_ATTENTION',
                  label: t('vehicles.condition.needsAttention'),
                },
              ]}
            />
          )}
        </form.AppField>
        <form.AppField name="inspectionValidUntil">
          {(field) => (
            <field.TextField
              label={t('vehicles.form.inspectionValidUntil')}
              name="inspectionValidUntil"
              placeholder="YYYY-MM-DD"
              type="date"
            />
          )}
        </form.AppField>
      </div>
      <div className="space-y-2">
        <label
          className="block font-medium text-gray-700 text-sm"
          htmlFor="vehicle-photos"
        >
          {t('vehicles.form.photos')}
        </label>
        <FileUpload
          accept="image/*"
          folder="vehicles"
          id="vehicle-photos"
          multiple
          onUploadComplete={setUploadedFiles}
          showPreview
          showValidation
          uploadType="vehicle"
        />
        <p className="text-gray-500 text-xs">
          {t(
            'vehicles.form.photosHelp',
            'Max 8 photos, will be automatically compressed for optimal performance'
          )}
        </p>
      </div>
      <form.AppField name="equipment">
        {(field) => (
          <field.TagsInput
            label={t('vehicles.form.equipment')}
            name="equipment"
            placeholder={t('vehicles.form.equipmentPlaceholder')}
          />
        )}
      </form.AppField>
      <form.AppField name="inspectionsNotes">
        {(field) => (
          <field.Textarea
            label={t('vehicles.form.inspectionsNotes')}
            name="inspectionsNotes"
            rows={3}
          />
        )}
      </form.AppField>
      <form.AppField name="description">
        {(field) => (
          <field.Textarea
            label={t('vehicles.form.description')}
            name="description"
            rows={4}
          />
        )}
      </form.AppField>
      <div className="flex items-center gap-3">
        {onCancel && (
          <form.CancelButton onClick={onCancel}>
            {t('common.cancel')}
          </form.CancelButton>
        )}
        <form.SubmitButton loading={loading}>
          {loading ? t('common.saving') : t('common.save')}
        </form.SubmitButton>
      </div>
    </form>
  );
};

export default CreateVehicleForm;
