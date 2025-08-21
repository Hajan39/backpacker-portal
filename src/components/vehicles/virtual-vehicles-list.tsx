import { formatDistanceToNow } from 'date-fns';
import { Calendar, Car, MapPin, User } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../contexts/toast/toast-context';
import { VehiclesService } from '../../services/vehicles/vehicles-service';
import type { Vehicle } from '../../types/vehicles';
import VirtualGrid from '../layout/virtual-grid';
import { SkeletonCard } from '../ui/skeleton';

type VirtualVehiclesListProps = {
  onVehicleClick?: (vehicle: Vehicle) => void;
  className?: string;
};

const VirtualVehiclesList: React.FC<VirtualVehiclesListProps> = ({
  onVehicleClick,
  className = '',
}) => {
  const { t } = useTranslation();
  const { showError } = useToast();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  // Virtual grid configuration
  const ITEM_WIDTH = 300; // Width of each vehicle card
  const ITEM_HEIGHT = 280; // Height of each vehicle card
  const CONTAINER_WIDTH = 1200; // Width of the visible container
  const CONTAINER_HEIGHT = 600; // Height of the visible container

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const result = await VehiclesService.getPublicVehicles(); // Load more for virtual scrolling
      setVehicles(result);
    } catch (err: unknown) {
      showError(
        'Failed to load vehicles',
        err instanceof Error ? err.message : 'Please try again'
      );
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const handleVehicleClick = (vehicle: Vehicle) => {
    onVehicleClick?.(vehicle);
  };

  const renderVehicleItem = (vehicle: Vehicle) => (
    <button
      className="h-full cursor-pointer rounded-lg border border-primary-200 bg-white p-4 transition-shadow hover:border-primary-300 hover:shadow-md"
      onClick={() => handleVehicleClick(vehicle)}
      type="button"
    >
      <div className="flex h-full flex-col">
        {/* Vehicle Image Placeholder */}
        <div className="mb-3 flex h-32 w-full items-center justify-center rounded-lg bg-primary-100">
          <Car className="h-8 w-8 text-primary-400" />
        </div>

        {/* Vehicle Info */}
        <div className="flex-1">
          <div className="mb-2 flex items-center gap-2">
            <h3 className="line-clamp-1 font-semibold text-lg text-primary-800">
              {vehicle.make} {vehicle.model}
            </h3>
            {vehicle.visibility === 'PUBLIC' && (
              <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-1 font-medium text-green-800 text-xs">
                {t('vehicles.visibility.public', 'Public')}
              </span>
            )}
          </div>

          <div className="mb-3 space-y-2 text-primary-700 text-sm">
            <div className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              <span>{vehicle.location}</span>
            </div>
            {vehicle.year && (
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                <span>{vehicle.year}</span>
              </div>
            )}
            {vehicle.mileageKm && (
              <div className="flex items-center gap-1">
                <span>{vehicle.mileageKm.toLocaleString()} km</span>
              </div>
            )}
          </div>

          {vehicle.description && (
            <p className="mb-3 line-clamp-2 text-primary-700 text-sm">
              {vehicle.description}
            </p>
          )}

          {vehicle.equipment && vehicle.equipment.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {vehicle.equipment.slice(0, 3).map((item) => (
                <span
                  className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 font-medium text-gray-800 text-xs"
                  key={item}
                >
                  {item}
                </span>
              ))}
              {vehicle.equipment.length > 3 && (
                <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 font-medium text-gray-800 text-xs">
                  +{vehicle.equipment.length - 3}{' '}
                  {t('vehicles.equipment.more', 'more')}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-auto border-gray-100 border-t pt-3">
          <div className="flex items-center justify-between text-gray-500 text-sm">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span>
                {vehicle.ownerId || t('vehicles.owner.anonymous', 'Anonymous')}
              </span>
            </div>
            <span>
              {formatDistanceToNow(vehicle.createdAt.toDate(), {
                addSuffix: true,
              })}
            </span>
          </div>
        </div>
      </div>
    </button>
  );

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <SkeletonCard key={`skeleton-${index}-${Math.random()}`} />
        ))}
      </div>
    );
  }

  if (vehicles.length === 0) {
    return (
      <div className="py-12 text-center">
        <Car className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 font-medium text-gray-900 text-sm">
          {t('vehicles.noVehiclesFound', 'No vehicles found')}
        </h3>
        <p className="mt-1 text-gray-500 text-sm">
          {t(
            'vehicles.noVehiclesDescription',
            'Try adjusting your search or filters'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Performance info */}
      <div className="mb-4 text-gray-500 text-sm">
        {t(
          'vehicles.performance.info',
          'Showing {{count}} vehicles with virtual grid optimization',
          { count: vehicles.length }
        )}
      </div>

      {/* Virtual Grid */}
      <VirtualGrid
        className="rounded-lg border border-gray-200"
        containerHeight={CONTAINER_HEIGHT}
        containerWidth={CONTAINER_WIDTH}
        itemHeight={ITEM_HEIGHT}
        items={vehicles}
        itemWidth={ITEM_WIDTH}
        overscan={3}
        renderItem={renderVehicleItem}
      />
    </div>
  );
};

export default VirtualVehiclesList;
