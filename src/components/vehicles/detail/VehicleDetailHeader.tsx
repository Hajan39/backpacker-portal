import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Vehicle } from '@/types/vehicles';

type VehicleDetailHeaderProps = {
  vehicle: Vehicle;
  canAccess: boolean;
};

export const VehicleDetailHeader: React.FC<VehicleDetailHeaderProps> = ({
  vehicle,
  canAccess,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-bold text-2xl text-gray-900 md:text-3xl">
              {vehicle.make} {vehicle.model}
            </h1>
            {vehicle.year && (
              <Badge className="text-sm" variant="secondary">
                {vehicle.year}
              </Badge>
            )}
            <Badge
              className="text-sm"
              variant={
                vehicle.condition === 'EXCELLENT' ? 'default' : 'secondary'
              }
            >
              {vehicle.condition
                ? t(
                    `vehicles.condition.${vehicle.condition}`,
                    vehicle.condition
                  )
                : t('vehicles.condition.undefined', 'Not specified')}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-gray-600 text-sm">
            {vehicle.location && (
              <span className="flex items-center gap-1">
                <span className="font-medium">
                  {t('vehicles.location', 'Location')}:
                </span>
                <span>{vehicle.location}</span>
              </span>
            )}
          </div>
        </div>
        {!canAccess && (
          <Button asChild size="sm" variant="outline">
            <a href="/auth/login">
              {t('auth.signIn', 'Sign In to View Details')}
            </a>
          </Button>
        )}
      </div>
    </div>
  );
};
