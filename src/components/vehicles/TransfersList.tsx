import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/auth/auth-context';
import { VehicleTransferService } from '@/services/vehicles/vehicle-transfer-service';
import { VehiclesService } from '@/services/vehicles/vehicles-service';
import { db } from '@/settings/firebase';
import type {
  Vehicle,
  VehicleListing,
  VehicleTransfer,
} from '@/types/vehicles';
import { TransferConfirmationModal } from './TransferConfirmationModal';

type TransfersListProps = {
  className?: string;
  onTransferUpdated?: () => void;
};

export function TransfersList({
  className = '',
  onTransferUpdated,
}: TransfersListProps) {
  const { t } = useTranslation();
  const [transfers, setTransfers] = useState<VehicleTransfer[]>([]);
  const [vehicles, setVehicles] = useState<Record<string, Vehicle>>({});
  const [listings, setListings] = useState<Record<string, VehicleListing>>({});
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) {
      return;
    }

    const loadTransfers = async () => {
      try {
        setLoading(true);
        const myTransfers =
          await VehicleTransferService.getMyTransfers(currentUser);
        setTransfers(myTransfers);

        // Načtení vozidel a listingů použitých v převodech
        const vehicleIds = Array.from(
          new Set(myTransfers.map((t) => t.vehicleId))
        );
        const listingIds = Array.from(
          new Set(myTransfers.map((t) => t.listingId))
        );

        const [vehicleDocs, listingDocs] = await Promise.all([
          Promise.all(
            vehicleIds.map(async (id) => {
              try {
                const v = await VehiclesService.getVehicleById(id);
                return [id, v] as const;
              } catch {
                return [id, undefined] as const;
              }
            })
          ),
          Promise.all(
            listingIds.map(async (id) => {
              try {
                const ref = doc(db, 'vehicleListings', id);
                const snap = await getDoc(ref);
                if (snap.exists()) {
                  const data = snap.data() as Omit<VehicleListing, 'id'>;
                  const listing: VehicleListing = { id: snap.id, ...data };
                  return [id, listing] as const;
                }
                return [id, undefined] as const;
              } catch {
                return [id, undefined] as const;
              }
            })
          ),
        ]);

        const vehiclesMap: Record<string, Vehicle> = {};
        for (const [id, v] of vehicleDocs) {
          if (v) {
            vehiclesMap[id] = v;
          }
        }
        setVehicles(vehiclesMap);

        const listingsMap: Record<string, VehicleListing> = {};
        for (const [id, l] of listingDocs) {
          if (l) {
            listingsMap[id] = l;
          }
        }
        setListings(listingsMap);
      } catch (error) {
        console.error('Failed to load transfers:', error);
      } finally {
        setLoading(false);
      }
    };

    loadTransfers();
  }, [currentUser]);

  const handleTransferUpdated = () => {
    onTransferUpdated?.();
    // Reload transfers
    if (currentUser) {
      VehicleTransferService.getMyTransfers(currentUser).then(setTransfers);
    }
  };

  if (loading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="animate-pulse">
          <div className="mb-4 h-4 w-1/4 rounded bg-gray-200" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div className="h-20 rounded bg-gray-200" key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (transfers.length === 0) {
    return (
      <div className={`py-8 text-center ${className}`}>
        <p className="text-gray-500">
          {t(
            'vehicles.transfers.noTransfers',
            "You don't have any active vehicle transfers."
          )}
        </p>
      </div>
    );
  }

  const getStatusBadge = (transfer: VehicleTransfer) => {
    const baseClasses =
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';

    switch (transfer.status) {
      case 'PENDING':
        return (
          <span className={`${baseClasses} bg-yellow-100 text-yellow-800`}>
            {t('vehicles.transfers.status.pending', 'Waiting for confirmation')}
          </span>
        );
      case 'COMPLETED':
        return (
          <span className={`${baseClasses} bg-green-100 text-green-800`}>
            {t('vehicles.transfers.status.completed', 'Completed')}
          </span>
        );
      case 'CANCELLED':
        return (
          <span className={`${baseClasses} bg-red-100 text-red-800`}>
            {t('vehicles.transfers.status.cancelled', 'Cancelled')}
          </span>
        );
      default:
        return (
          <span className={`${baseClasses} bg-gray-100 text-gray-800`}>
            {t('vehicles.transfers.status.unknown', 'Unknown status')}
          </span>
        );
    }
  };

  const getVehicleInfo = (transfer: VehicleTransfer) => {
    const vehicle = vehicles[transfer.vehicleId];
    if (!vehicle) {
      return {
        title: t('vehicles.transfers.loading', 'Loading...'),
        make: '',
        model: '',
        year: 0,
        mileageKm: 0,
        location: '',
      };
    }
    return vehicle;
  };

  const getListingInfo = (transfer: VehicleTransfer) => {
    const listing = listings[transfer.listingId];
    if (!listing) {
      return {
        price: 0,
        currency: 'EUR',
      };
    }
    return listing;
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <h2 className="font-semibold text-gray-900 text-lg">
        {t('vehicles.transfers.title', 'My Vehicle Transfers')}
      </h2>

      <div className="space-y-3">
        {transfers.map((transfer) => {
          const vehicle = getVehicleInfo(transfer);
          const listing = getListingInfo(transfer);
          const isSeller = transfer.sellerId === currentUser?.uid;
          const isBuyer = transfer.buyerId === currentUser?.uid;

          return (
            <div
              className="rounded-lg border border-gray-200 bg-white p-4 transition-colors hover:border-gray-300"
              key={transfer.id}
            >
              <div className="mb-3 flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="mb-1 font-medium text-gray-900">
                    {vehicle.title || `${vehicle.make} ${vehicle.model}`}
                  </h3>
                  <div className="flex items-center gap-4 text-gray-600 text-sm">
                    <span>{vehicle.year}</span>
                    <span>{vehicle.mileageKm.toLocaleString()} km</span>
                    <span>{vehicle.location}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(transfer)}
                  {listing.price > 0 && (
                    <span className="font-medium text-gray-900 text-sm">
                      {listing.price.toLocaleString()} {listing.currency}
                    </span>
                  )}
                </div>
              </div>

              <div className="mb-3 flex items-center justify-between text-gray-600 text-sm">
                <div>
                  <span className="font-medium">
                    {t('vehicles.confirmation.labels.seller', 'Seller:')}
                  </span>{' '}
                  {isSeller
                    ? t('vehicles.confirmation.labels.you', 'You')
                    : t(
                        'vehicles.confirmation.labels.seller',
                        'Seller:'
                      ).replace(':', '')}
                </div>
                <div>
                  <span className="font-medium">
                    {t('vehicles.confirmation.labels.buyer', 'Buyer:')}
                  </span>{' '}
                  {isBuyer
                    ? t('vehicles.confirmation.labels.you', 'You')
                    : transfer.buyerEmail}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-gray-500 text-sm">
                  {t('vehicles.transfers.created', 'Created:')}{' '}
                  {transfer.createdAt?.toDate?.()?.toLocaleDateString() ||
                    t('vehicles.transfers.unknown', 'Unknown')}
                </div>

                <TransferConfirmationModal
                  onTransferCancelled={handleTransferUpdated}
                  onTransferConfirmed={handleTransferUpdated}
                  transfer={transfer}
                  vehicle={vehicle as Vehicle}
                >
                  <button
                    className="font-medium text-primary-600 text-sm hover:text-primary-700"
                    type="button"
                  >
                    {t('vehicles.transfers.viewDetails', 'View details')}
                  </button>
                </TransferConfirmationModal>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
