import type React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { VehiclesService } from '../../services/vehicles/vehicles-service';
import { Button } from '../ui/button';

type VehicleVisibilityToggleProps = {
  vehicleId: string;
  visibility: string;
  onVisibilityChange: (visibility: string) => void;
};

const VehicleVisibilityToggle: React.FC<VehicleVisibilityToggleProps> = ({
  vehicleId,
  visibility,
  onVisibilityChange,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  const handleToggleVisibility = async () => {
    if (!currentUser) {
      return;
    }

    try {
      const newVisibility = visibility === 'PRIVATE' ? 'PUBLIC' : 'PRIVATE';
      await VehiclesService.updateVehicle(
        vehicleId,
        { visibility: newVisibility },
        currentUser
      );
      onVisibilityChange(newVisibility);
    } catch (error) {
      console.error('Failed to update visibility:', error);
    }
  };

  return (
    <div className="rounded-lg border border-primary-100 bg-white p-4 shadow-sm transition-colors hover:border-primary-200">
      <div className="flex items-center justify-between">
        <div className="font-medium text-primary-800">
          {t('vehicles.edit.visibility', 'Vehicle visibility')}
        </div>
        {visibility === 'PRIVATE' ? (
          <Button onClick={handleToggleVisibility} variant="secondary">
            {t('vehicles.my.publish', 'Publish')}
          </Button>
        ) : (
          <div className="flex items-center gap-3">
            <span className="rounded bg-gray-100 px-3 py-1 text-gray-700 text-sm">
              {t('vehicles.my.public', 'Public')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default VehicleVisibilityToggle;
