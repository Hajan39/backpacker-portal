import { useAuth } from '@contexts/auth/auth-context';
import { VehiclesService } from '@services/vehicles/vehicles-service';
import { useNavigate, useParams } from '@tanstack/react-router';
import { Button } from '@ui/button';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { storage } from '@/settings/firebase';
import type {
  UpdateVehicleData,
  Vehicle,
  VehicleListing,
  VehicleVisibility,
} from '@/types/vehicles';
import VehicleEquipmentInput from '../vehicles/vehicle-equipment-input';
import VehicleFormFields from '../vehicles/vehicle-form-fields';
import VehicleListingManager from '../vehicles/vehicle-listing-manager';
import VehiclePhotoManager from '../vehicles/vehicle-photo-manager';
import VehicleVisibilityToggle from '../vehicles/vehicle-visibility-toggle';

// Constants for magic numbers
const MAX_PHOTOS = 5;

const EditVehiclePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const params = useParams({ from: '/marketplace/vehicles/$vehicleId/edit' });
  const vehicleId = params.vehicleId as string;

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<UpdateVehicleData>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [mainPhotoIdx, setMainPhotoIdx] = useState<number>(0);
  const [listing, setListing] = useState<VehicleListing | null>(null);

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
          equipment: data.equipment ?? [],
          condition: data.condition ?? 'GOOD',
          inspectionValidUntil: data.inspectionValidUntil ?? '',
          inspectionsNotes: data.inspectionsNotes ?? '',
          visibility: data.visibility,
        });
        if (currentUser) {
          const l = await VehiclesService.getListingForVehicle(
            data.id,
            currentUser
          );
          setListing(l);
        }
      }
      setLoading(false);
    };
    load();
  }, [vehicleId, currentUser]);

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
      let photos: string[] = vehicle?.photos ?? [];
      // Reorder main photo if user chose a different main among existing
      if (
        photos.length > 0 &&
        mainPhotoIdx >= 0 &&
        mainPhotoIdx < photos.length
      ) {
        const main = photos[mainPhotoIdx];
        photos = [main, ...photos.filter((p) => p !== main)];
      }
      // Upload new files (limit total to 5)
      if (newFiles.length > 0) {
        const canAdd = Math.max(0, MAX_PHOTOS - photos.length);
        const toUpload = newFiles.slice(0, canAdd);
        const uploaded = await Promise.all(
          toUpload.map(async (file) => {
            const path = `vehicles/${currentUser.uid}/${Date.now()}-${file.name}`;
            const r = ref(storage, path);
            await uploadBytes(r, file);
            return await getDownloadURL(r);
          })
        );
        photos = [...photos, ...uploaded].slice(0, MAX_PHOTOS);
      }

      await VehiclesService.updateVehicle(
        vehicleId,
        { ...form, photos },
        currentUser
      );
      navigate({
        to: '/marketplace/vehicles/my',
      });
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
              {t('common.loading', 'Loading...')}
            </span>
          </div>

          {vehicle && (
            <>
              <VehicleVisibilityToggle
                onVisibilityChange={(newVisibility) => {
                  setVehicle((prev) =>
                    prev
                      ? {
                          ...prev,
                          visibility: newVisibility as VehicleVisibility,
                        }
                      : null
                  );
                }}
                vehicleId={vehicleId}
                visibility={vehicle.visibility}
              />

              <VehicleListingManager
                listing={listing}
                onListingChange={setListing}
                vehicleId={vehicleId}
              />
            </>
          )}
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-lg border bg-white p-6 text-gray-700">
            {t('vehicles.edit.notFound', 'Vehicle not found.')}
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
          <h1 className="font-semibold text-2xl text-gray-900">
            {t('vehicles.edit.title', 'Edit vehicle')}
          </h1>

          <h2 className="mb-4 font-semibold text-gray-900 text-lg">
            {t('vehicles.edit.formTitle', 'Vehicle Details')}
          </h2>

          {error && (
            <div className="mb-4 rounded border border-danger-200 bg-danger-50 p-3 text-danger-700 text-sm">
              {error}
            </div>
          )}

          <VehicleFormFields form={form} onFieldChange={updateField} />

          <VehicleEquipmentInput
            equipment={form.equipment ?? []}
            onEquipmentChange={(equipment) =>
              updateField('equipment', equipment)
            }
          />

          <VehiclePhotoManager
            mainPhotoIdx={mainPhotoIdx}
            onMainPhotoChange={setMainPhotoIdx}
            onNewFilesChange={setNewFiles}
            photos={vehicle.photos ?? []}
          />

          <div className="flex items-center gap-3">
            <Button
              disabled={saving}
              onClick={() =>
                navigate({
                  to: '/marketplace/vehicles/my',
                })
              }
              type="button"
              variant="secondary"
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button disabled={saving} type="submit">
              {saving
                ? t('common.saving', 'Saving...')
                : t('common.save', 'Save')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditVehiclePage;
