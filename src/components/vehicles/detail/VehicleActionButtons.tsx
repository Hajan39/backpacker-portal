import { Link, useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { MessagesService } from '@/services/messages/messages-service';
import type { CreateConversationData } from '@/types/messages';
import type { UserProfile } from '@/types/user';
import type { Vehicle } from '@/types/vehicles';

type VehicleActionButtonsProps = {
  vehicle: Vehicle;
  ownerProfile: UserProfile | null;
  currentUser: any;
  canAccess: boolean;
};

export const VehicleActionButtons: React.FC<VehicleActionButtonsProps> = ({
  vehicle,
  ownerProfile,
  currentUser,
  canAccess,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleMessageOwner = async () => {
    if (!(currentUser && ownerProfile)) return;

    try {
      const data: CreateConversationData = {
        participantIds: [ownerProfile.uid],
        type: 'VEHICLE',
        topicRef: { type: 'VEHICLE', id: vehicle.id },
      };

      const conv = await MessagesService.getOrCreateConversation(
        data,
        currentUser
      );

      await navigate({
        to: '/user/messages',
        search: { convId: conv.id },
      });
    } catch (error) {
      console.error('Failed to create conversation:', error);
    }
  };

  const isOwner = currentUser?.uid === vehicle.ownerId;

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      {!isOwner && canAccess && (
        <Button
          className="flex-1"
          onClick={handleMessageOwner}
          size="lg"
          variant="outline"
        >
          {t('vehicles.actions.messageOwner', 'Message Owner')}
        </Button>
      )}

      <Button asChild className="flex-1" size="lg" variant="outline">
        <Link to="/marketplace/vehicles">
          {t('vehicles.actions.backToList', 'Back to Vehicles')}
        </Link>
      </Button>
    </div>
  );
};
