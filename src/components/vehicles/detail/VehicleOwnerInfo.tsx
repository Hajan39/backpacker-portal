import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { UserProfile } from '@/types/user';

type VehicleOwnerInfoProps = {
  ownerProfile: UserProfile | null;
};

export const VehicleOwnerInfo: React.FC<VehicleOwnerInfoProps> = ({
  ownerProfile,
}) => {
  const { t } = useTranslation();

  if (!ownerProfile) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span>{t('vehicles.owner.title', 'Owner')}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 font-semibold text-lg text-primary-700">
            {ownerProfile.displayName?.charAt(0).toUpperCase() ||
              ownerProfile.firstName?.charAt(0).toUpperCase() ||
              '?'}
          </div>
          <div>
            <h4 className="font-medium text-gray-900">
              {ownerProfile.displayName ||
                `${ownerProfile.firstName || ''} ${ownerProfile.lastName || ''}`.trim() ||
                t('vehicles.owner.anonymous', 'Anonymous')}
            </h4>
            {ownerProfile.location && (
              <p className="text-gray-600 text-sm">{ownerProfile.location}</p>
            )}
          </div>
        </div>

        {ownerProfile.bio && (
          <div>
            <h5 className="mb-2 font-medium text-gray-900">
              {t('vehicles.owner.about', 'About')}
            </h5>
            <p className="text-gray-700 text-sm">{ownerProfile.bio}</p>
          </div>
        )}

        {ownerProfile.travelExperience && (
          <div className="flex items-center gap-4 text-sm">
            <span>
              <span className="font-medium">
                {t('vehicles.owner.experience', 'Travel Experience')}:
              </span>{' '}
              {t(
                `user.experience.${ownerProfile.travelExperience}`,
                ownerProfile.travelExperience
              )}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
