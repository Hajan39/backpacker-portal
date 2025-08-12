import { useNavigate, useParams } from '@tanstack/react-router';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { VehiclesService } from '../../services/vehicles/vehicles-service';
import { storage } from '../../settings/firebase';
import type {
  UpdateVehicleData,
  Vehicle,
  VehicleListing,
} from '../../types/vehicles';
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
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [mainPhotoIdx, setMainPhotoIdx] = useState<number>(0);
  const [listing, setListing] = useState<VehicleListing | null>(null);
  const [listingPrice, setListingPrice] = useState<number>(0);
  const [listingCurrency, setListingCurrency] = useState<string>('EUR');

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
          if (l) {
            setListingPrice(l.price ?? 0);
            setListingCurrency(l.currency ?? 'EUR');
          }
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
        const canAdd = Math.max(0, 5 - photos.length);
        const toUpload = newFiles.slice(0, canAdd);
        const uploaded = await Promise.all(
          toUpload.map(async (file) => {
            const path = `vehicles/${currentUser.uid}/${Date.now()}-${file.name}`;
            const r = ref(storage, path);
            await uploadBytes(r, file);
            return await getDownloadURL(r);
          })
        );
        photos = [...photos, ...uploaded].slice(0, 5);
      }

      await VehiclesService.updateVehicle(
        vehicleId,
        { ...form, photos },
        currentUser
      );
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
          {/* Visibility toggle */}
          <div className="rounded-lg border border-gray-100 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="font-medium text-gray-900">
                {t('vehicles.edit.visibility', 'Zveřejnění vozidla')}
              </div>
              {vehicle && vehicle.visibility === 'PRIVATE' ? (
                <Button
                  onClick={async () => {
                    if (!currentUser) {
                      return;
                    }
                    await VehiclesService.updateVehicle(
                      vehicleId,
                      { visibility: 'PUBLIC' },
                      currentUser
                    );
                    const fresh =
                      await VehiclesService.getVehicleById(vehicleId);
                    setVehicle(fresh);
                  }}
                  variant="secondary"
                >
                  {t('vehicles.my.publish', 'Zveřejnit')}
                </Button>
              ) : (
                <span className="rounded bg-gray-100 px-3 py-1 text-gray-700 text-sm">
                  {t('vehicles.my.public', 'Veřejné')}
                </span>
              )}
            </div>
          </div>

          {/* Listing management */}
          <div className="rounded-lg border border-gray-100 bg-white p-4 shadow-sm">
            <div className="mb-3 font-medium text-gray-900">
              {t('vehicles.edit.listing', 'Prodejní inzerát')}
            </div>
            {listing ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Input
                    id="listing-price"
                    label={t('vehicles.listModal.price', 'Cena')}
                    onChange={(e) => setListingPrice(Number(e.target.value))}
                    type="number"
                    value={listingPrice}
                  />
                  <Input
                    id="listing-currency"
                    label={t('vehicles.listModal.currency', 'Měna (ISO)')}
                    onChange={(e) =>
                      setListingCurrency(e.target.value.toUpperCase())
                    }
                    value={listingCurrency}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded bg-primary-100 px-3 py-1 text-primary-800 text-sm">
                    {t('vehicles.my.listing', 'Inzerát')}: {listing.status}
                  </span>
                  <Button
                    onClick={async () => {
                      if (!currentUser) {
                        return;
                      }
                      const updated = await VehiclesService.updateListing(
                        listing.id,
                        { price: listingPrice, currency: listingCurrency },
                        currentUser
                      );
                      setListing(updated);
                    }}
                    variant="outline"
                  >
                    {t('common.save', 'Uložit')}
                  </Button>
                  {listing.status === 'ACTIVE' ? (
                    <Button
                      onClick={async () => {
                        if (!currentUser) {
                          return;
                        }
                        const updated = await VehiclesService.updateListing(
                          listing.id,
                          { status: 'CANCELLED' },
                          currentUser
                        );
                        setListing(updated);
                      }}
                      variant="secondary"
                    >
                      {t('vehicles.my.takeOffSale', 'Stáhnout z prodeje')}
                    </Button>
                  ) : (
                    <Button
                      onClick={async () => {
                        if (!currentUser) {
                          return;
                        }
                        const updated = await VehiclesService.updateListing(
                          listing.id,
                          { status: 'ACTIVE' },
                          currentUser
                        );
                        setListing(updated);
                      }}
                    >
                      {t('vehicles.my.listForSale', 'Vystavit na prodej')}
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Input
                    id="new-listing-price"
                    label={t('vehicles.listModal.price', 'Cena')}
                    onChange={(e) => setListingPrice(Number(e.target.value))}
                    type="number"
                    value={listingPrice}
                  />
                  <Input
                    id="new-listing-currency"
                    label={t('vehicles.listModal.currency', 'Měna (ISO)')}
                    onChange={(e) =>
                      setListingCurrency(e.target.value.toUpperCase())
                    }
                    value={listingCurrency}
                  />
                </div>
                <div>
                  <Button
                    onClick={async () => {
                      if (!(currentUser && vehicle)) {
                        return;
                      }
                      const created = await VehiclesService.createListing(
                        {
                          vehicleId: vehicle.id,
                          price: listingPrice,
                          currency: listingCurrency,
                        },
                        currentUser
                      );
                      setListing(created);
                    }}
                  >
                    {t('vehicles.listModal.confirm', 'Vystavit')}
                  </Button>
                </div>
              </div>
            )}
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
            <div>
              <label
                className="mb-1 block font-medium text-gray-700 text-sm"
                htmlFor="condition"
              >
                {t('vehicles.form.condition', 'Technický stav')}
              </label>
              <select
                className="block w-full rounded-md border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                id="condition"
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
            <Input
              id="inspectionValidUntil"
              label={t('vehicles.form.inspectionValidUntil', 'STK platná do')}
              onChange={(e) =>
                updateField('inspectionValidUntil', e.target.value)
              }
              type="date"
              value={form.inspectionValidUntil ?? ''}
            />
          </div>
          <div>
            <label
              className="mb-1 block font-medium text-gray-700 text-sm"
              htmlFor="equipment"
            >
              {t('vehicles.form.equipment', 'Vybavení (potvrďte Enterem)')}
            </label>
            <input
              className="w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              id="equipment"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const value = (e.target as HTMLInputElement).value.trim();
                  if (value && !(form.equipment ?? []).includes(value)) {
                    updateField('equipment', [
                      ...(form.equipment ?? []),
                      value,
                    ]);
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
              className="mb-1 block font-medium text-gray-700 text-sm"
              htmlFor="inspectionsNotes"
            >
              {t(
                'vehicles.form.inspectionsNotes',
                'Poznámky k prohlídkám / servisu'
              )}
            </label>
            <textarea
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              id="inspectionsNotes"
              onChange={(e) => updateField('inspectionsNotes', e.target.value)}
              rows={3}
              value={form.inspectionsNotes ?? ''}
            />
          </div>
          <div>
            <label
              className="mb-1 block font-medium text-gray-700 text-sm"
              htmlFor="photos"
            >
              {t('vehicles.form.photos', 'Fotky vozidla (max 5)')}
            </label>
            {vehicle?.photos && vehicle.photos.length > 0 && (
              <div className="mb-3">
                <div className="mb-2 text-gray-600 text-sm">
                  {t('vehicles.form.mainPhoto', 'Vyberte hlavní fotku')}:
                </div>
                <div className="flex flex-wrap gap-3">
                  {vehicle.photos.map((src, idx) => (
                    <button
                      className={`relative rounded-md ring-2 ${mainPhotoIdx === idx ? 'ring-primary-500' : 'ring-transparent'}`}
                      key={src}
                      onClick={() => setMainPhotoIdx(idx)}
                      type="button"
                    >
                      <img
                        alt={t('vehicles.form.mainPhoto', 'Hlavní fotografie')}
                        className="h-20 w-28 rounded object-cover"
                        src={src}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
            <input
              accept="image/*"
              className="block w-full text-gray-600 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-primary-600 file:px-3 file:py-2 file:text-white hover:file:bg-primary-700"
              id="photos"
              multiple
              onChange={(e) => setNewFiles(Array.from(e.target.files ?? []))}
              type="file"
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
