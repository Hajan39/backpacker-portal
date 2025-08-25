import { useAuth } from '@contexts/auth/auth-context';
import { Link } from '@tanstack/react-router';
import { Calendar, Car, Eye, MapPin, Tag } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Vehicle, VehicleListing } from '@/types/vehicles';
import { canInteract } from '@/utils/auth-utils';

type VehicleCardProps = {
  vehicle: Vehicle;
  listing: VehicleListing;
  className?: string;
};

const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle,
  listing,
  className = '',
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  const canInteractWithVehicles = canInteract(currentUser);
  const mainPhoto = vehicle.photos?.[0];
  const additionalPhotos = vehicle.photos?.slice(1, 4) || [];
  const hasMorePhotos = vehicle.photos && vehicle.photos.length > 4;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800';
      case 'PENDING_TRANSFER':
        return 'bg-yellow-100 text-yellow-800';
      case 'SOLD':
        return 'bg-gray-100 text-gray-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return t('vehicles.market.listing.status.active', 'Active');
      case 'PENDING_TRANSFER':
        return t('vehicles.market.listing.status.pending', 'Pending');
      case 'SOLD':
        return t('vehicles.market.listing.status.sold', 'Sold');
      case 'CANCELLED':
        return t('vehicles.market.listing.status.cancelled', 'Cancelled');
      default:
        return status;
    }
  };

  const getConditionText = (condition?: string) => {
    if (!condition) {
      return '';
    }

    switch (condition) {
      case 'EXCELLENT':
        return t('vehicles.condition.excellent', 'Excellent');
      case 'GOOD':
        return t('vehicles.condition.good', 'Good');
      case 'FAIR':
        return t('vehicles.condition.fair', 'Fair');
      case 'NEEDS_ATTENTION':
        return t('vehicles.condition.needsAttention', 'Needs attention');
      default:
        return condition;
    }
  };

  return (
    <div
      className={`group hover:-translate-y-1 relative overflow-hidden rounded-xl bg-white shadow-sm transition-all duration-300 hover:shadow-lg ${className}`}
    >
      {/* Status Badge */}
      <div className="absolute top-3 left-3 z-10">
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 font-medium text-xs ${getStatusColor(listing.status)}`}
        >
          {getStatusText(listing.status)}
        </span>
      </div>

      {/* Main Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        {mainPhoto ? (
          <img
            alt={vehicle.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            height={300}
            loading="lazy"
            src={mainPhoto}
            width={400}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gray-200">
            <Car className="h-16 w-16 text-gray-400" />
          </div>
        )}

        {/* Additional Photos Overlay */}
        {additionalPhotos.length > 0 && (
          <div className="absolute bottom-2 right-2 flex gap-1">
            {additionalPhotos.map((photo, index) => (
              <div className="relative" key={`${vehicle.id}-photo-${index + 1}`}>
                <img
                  alt={`${vehicle.title} ${index + 2}`}
                  className="h-8 w-8 rounded object-cover ring-2 ring-white"
                  height={32}
                  loading="lazy"
                  src={photo}
                  width={32}
                />
                {index === additionalPhotos.length - 1 && hasMorePhotos && (
                  <div className="absolute inset-0 flex items-center justify-center rounded bg-black/50 font-medium text-white text-xs">
                    +{vehicle.photos ? vehicle.photos.length - 4 : 0}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Price Badge */}
        <div className="absolute top-3 right-3 z-10">
          <div className="rounded-lg bg-white/95 px-3 py-2 shadow-sm backdrop-blur-sm">
            <div className="text-right">
              <div className="font-bold text-gray-900 text-lg">
                {listing.currency} {listing.price.toLocaleString()}
              </div>
              <div className="text-gray-500 text-xs">
                {t('vehicles.card.price', 'Price')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Title and Make/Model */}
        <div className="mb-3">
          <h3 className="mb-1 line-clamp-1 font-semibold text-gray-900 text-lg">
            {vehicle.title}
          </h3>
          <div className="flex items-center gap-2 text-gray-600 text-sm">
            <Car className="h-4 w-4" />
            <span>
              {vehicle.make} {vehicle.model}
            </span>
          </div>
        </div>

        {/* Key Details Grid */}
        <div className="mb-4 grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-gray-600 text-sm">
            <Calendar className="h-4 w-4 text-gray-400" />
            <span>{vehicle.year}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-600 text-sm">
            <Tag className="h-4 w-4 text-gray-400" />
            <span>{vehicle.mileageKm.toLocaleString()} km</span>
          </div>
        </div>

        {/* Location */}
        <div className="mb-3 flex items-center gap-2 text-gray-600 text-sm">
          <MapPin className="h-4 w-4 text-gray-400" />
          <span className="line-clamp-1">{vehicle.location}</span>
        </div>

        {/* Condition */}
        {vehicle.condition && (
          <div className="mb-3">
            <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 font-medium text-blue-700 text-xs">
              {getConditionText(vehicle.condition)}
            </span>
          </div>
        )}

        {/* Equipment Preview */}
        {vehicle.equipment && vehicle.equipment.length > 0 && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-1">
              {vehicle.equipment.slice(0, 3).map((item) => (
                <span
                  className="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 font-medium text-gray-700 text-xs"
                  key={item}
                >
                  {item}
                </span>
              ))}
              {vehicle.equipment.length > 3 && (
                <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 font-medium text-gray-700 text-xs">
                  +{vehicle.equipment.length - 3}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Description Preview */}
        {vehicle.description && (
          <p className="mb-4 line-clamp-2 text-gray-600 text-sm">
            {vehicle.description}
          </p>
        )}

        {/* Action Button */}
        <div className="mt-auto">
          {canInteractWithVehicles ? (
            <Link
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 font-medium text-sm text-white transition-colors hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              params={{ vehicleId: vehicle.id }}
              to="/vehicles/$vehicleId"
            >
              <Eye className="h-4 w-4" />
              {t('vehicles.market.listing.viewDetails', 'View Details')}
            </Link>
          ) : (
            <div className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 font-medium text-gray-500 text-sm">
              <Eye className="h-4 w-4" />
              {t(
                'vehicles.market.listing.loginRequired',
                'Sign in to view details'
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VehicleCard;
