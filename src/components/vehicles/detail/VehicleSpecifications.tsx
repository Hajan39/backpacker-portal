import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Vehicle } from '@/types/vehicles';

type VehicleSpecificationsProps = {
    vehicle: Vehicle;
};

export const VehicleSpecifications: React.FC<VehicleSpecificationsProps> = ({
    vehicle,
}) => {
    const { t } = useTranslation();

    const specifications = [
        {
            label: t('vehicles.specifications.make', 'Make'),
            value: vehicle.make,
        },
        {
            label: t('vehicles.specifications.model', 'Model'),
            value: vehicle.model,
        },
        {
            label: t('vehicles.specifications.year', 'Year'),
            value: vehicle.year?.toString(),
        },
        {
            label: t('vehicles.specifications.mileage', 'Mileage'),
            value: vehicle.mileageKm
                ? `${vehicle.mileageKm.toLocaleString()} km`
                : undefined,
        },
    ].filter((spec) => spec.value);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <span>{t('vehicles.specifications.title', 'Specifications')}</span>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {specifications.map((spec, index) => (
                        <div className="flex justify-between py-2" key={index}>
                            <span className="font-medium text-gray-600 text-sm">
                                {spec.label}
                            </span>
                            <span className="text-gray-900 text-sm">{spec.value}</span>
                        </div>
                    ))}
                </div>

                {vehicle.equipment && vehicle.equipment.length > 0 && (
                    <div className="mt-6">
                        <h4 className="mb-3 font-medium text-gray-900">
                            {t('vehicles.equipment.title', 'Equipment')}
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {vehicle.equipment.map((item, index) => (
                                <Badge key={index} variant="outline">
                                    {t(`vehicles.equipment.${item}`, item)}
                                </Badge>
                            ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
