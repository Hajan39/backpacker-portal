import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/button';
import { useAuth } from '../../contexts/auth/auth-context';
import { useMessages } from '../../contexts/messages/messages-context';
import { VehiclesService } from '../../services/vehicles/vehicles-service';
import type { Vehicle } from '../../types/vehicles';

export const Route = createFileRoute('/vehicles/$vehicleId')({
  component: VehicleDetailPage,
});

function VehicleDetailPage() {
  const { t } = useTranslation();
  const { vehicleId } = Route.useParams();
  const navigate = useNavigate();
  const { openOrStartConversation } = useMessages();
  const { currentUser } = useAuth();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const v = await VehiclesService.getVehicleById(vehicleId);
        setVehicle(v);
        // Listing might be public; fetch without auth variant is not defined, so skip if needed
        // We still show vehicle core info and photos
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [vehicleId]);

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
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-gray-200 bg-white p-12 text-center">
            <div className="mb-2 font-semibold text-gray-900">
              {t('vehicles.detail.notFound', 'Vozidlo nebylo nalezeno')}
            </div>
            <div className="text-gray-600">
              {t(
                'vehicles.detail.notFoundDesc',
                'Zkontrolujte URL nebo kontaktujte vlastníka.'
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="font-bold text-2xl text-gray-900">{vehicle.title}</h1>
          <p className="text-gray-600">
            {vehicle.make} {vehicle.model} • {vehicle.year} •{' '}
            {t('vehicles.detail.mileage', 'Kilometry')}:{' '}
            {vehicle.mileageKm.toLocaleString()}
          </p>
          <p className="mt-1 text-gray-600">{vehicle.location}</p>
          {vehicle.ownerId && currentUser?.uid !== vehicle.ownerId && (
            <div className="mt-4">
              <Button
                onClick={() => {
                  if (currentUser) {
                    void openOrStartConversation({
                      type: 'VEHICLE',
                      topicRef: { type: 'VEHICLE', id: vehicle.id },
                      participantIds: [vehicle.ownerId as string],
                    })
                      .catch(() => {
                        // no-op
                      })
                      .finally(() => navigate({ to: '/messages' }));
                  } else {
                    navigate({ to: '/messages' });
                  }
                }}
              >
                {t('messages.contactSeller', 'Kontaktovat prodejce')}
              </Button>
            </div>
          )}
        </div>

        {vehicle.photos?.length > 0 && (
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {vehicle.photos.map((src) => (
              <img
                alt="vehicle"
                className="w-full rounded-lg object-cover"
                height="100%"
                key={src}
                src={src}
                width="100%"
              />
            ))}
          </div>
        )}

        {vehicle.description && (
          <div className="rounded-lg border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="mb-2 font-semibold text-gray-900 text-lg">
              {t('vehicles.form.description', 'Popis')}
            </h2>
            <p className="whitespace-pre-line text-gray-700">
              {vehicle.description}
            </p>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-gray-100 bg-white p-6 shadow-sm">
            <h3 className="mb-3 font-semibold text-gray-900">
              {t('vehicles.form.condition', 'Technický stav')}
            </h3>
            <p className="text-gray-700">
              {vehicle.condition
                ? {
                    EXCELLENT: t('vehicles.condition.excellent', 'Výborný'),
                    GOOD: t('vehicles.condition.good', 'Dobrý'),
                    FAIR: t('vehicles.condition.fair', 'Uspokojivý'),
                    NEEDS_ATTENTION: t(
                      'vehicles.condition.needsAttention',
                      'Vyžaduje pozornost'
                    ),
                  }[vehicle.condition]
                : t('common.notProvided', 'Neuvedeno')}
            </p>
            {vehicle.inspectionValidUntil && (
              <p className="mt-2 text-gray-700">
                {t('vehicles.form.inspectionValidUntil', 'STK platná do')}:{' '}
                {vehicle.inspectionValidUntil}
              </p>
            )}
          </div>
          <div className="rounded-lg border border-gray-100 bg-white p-6 shadow-sm">
            <h3 className="mb-3 font-semibold text-gray-900">
              {t('vehicles.form.equipment', 'Vybavení')}
            </h3>
            {vehicle.equipment && vehicle.equipment.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {vehicle.equipment.map((eq) => (
                  <span
                    className="rounded-full bg-primary-100 px-3 py-1 text-primary-800 text-xs"
                    key={eq}
                  >
                    {eq}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-gray-700">
                {t('common.notProvided', 'Neuvedeno')}
              </p>
            )}
            {vehicle.inspectionsNotes && (
              <p className="mt-3 text-gray-700">{vehicle.inspectionsNotes}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default VehicleDetailPage;
