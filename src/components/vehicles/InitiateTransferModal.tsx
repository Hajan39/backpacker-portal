import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Modal from '@/components/ui/modal';
import { useAuth } from '@/contexts/auth/auth-context';
import { useToast } from '@/contexts/toast/toast-context';
import { VehicleTransferService } from '@/services/vehicles/vehicle-transfer-service';
import type { Vehicle, VehicleListing } from '@/types/vehicles';

type InitiateTransferModalProps = {
  listing: VehicleListing;
  vehicle: Vehicle;
  onTransferInitiated?: () => void;
  children: React.ReactNode;
};

export function InitiateTransferModal({
  listing,
  vehicle,
  onTransferInitiated,
  children,
}: InitiateTransferModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [buyerEmail, setBuyerEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { showSuccess, showError } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerEmail.trim()) {
      return;
    }

    setIsLoading(true);
    try {
      await VehicleTransferService.initiateTransfer(
        listing.id,
        buyerEmail.trim(),
        currentUser
      );

      showSuccess(
        t('vehicles.transfer.initiate.successTitle', 'Transfer Initiated'),
        t(
          'vehicles.transfer.initiate.successMessage',
          'Buyer has been notified about the vehicle transfer.'
        )
      );

      setBuyerEmail('');
      setIsOpen(false);
      onTransferInitiated?.();
    } catch (error) {
      console.error('Failed to initiate transfer:', error);
      showError(
        t('vehicles.transfer.initiate.errorTitle', 'Error'),
        error instanceof Error
          ? error.message
          : t(
              'vehicles.transfer.initiate.errorMessage',
              'Failed to initiate vehicle transfer.'
            )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setBuyerEmail('');
    setIsOpen(false);
  };

  const footer = (
    <div className="flex justify-end gap-3">
      <Button
        disabled={isLoading}
        onClick={handleClose}
        type="button"
        variant="outline"
      >
        {t('vehicles.transfer.initiate.cancel', 'Cancel')}
      </Button>
      <Button
        disabled={isLoading}
        form="transfer-form"
        loading={isLoading}
        loadingText={t(
          'vehicles.transfer.initiate.initiating',
          'Initiating...'
        )}
        type="submit"
      >
        {t('vehicles.transfer.initiate.initiate', 'Initiate Transfer')}
      </Button>
    </div>
  );

  return (
    <>
      <button
        className="w-full text-left"
        onClick={() => setIsOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            setIsOpen(true);
          }
        }}
        type="button"
      >
        {children}
      </button>
      <Modal
        footer={footer}
        onClose={handleClose}
        open={isOpen}
        title={t(
          'vehicles.transfer.initiate.title',
          'Initiate Vehicle Transfer'
        )}
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            {t(
              'vehicles.transfer.initiate.description',
              'Enter the buyer\'s email to transfer ownership of "{vehicleTitle}".',
              { vehicleTitle: vehicle.title }
            )}
            {t(
              'vehicles.transfer.initiate.descriptionNote',
              'The buyer will be notified and will need to confirm the transfer.'
            )}
          </p>

          <form
            className="space-y-4"
            id="transfer-form"
            onSubmit={handleSubmit}
          >
            <div className="space-y-2">
              <Label htmlFor="buyerEmail">Email kupujícího</Label>
              <Input
                disabled={isLoading}
                id="buyerEmail"
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="kupujici@example.com"
                required
                type="email"
                value={buyerEmail}
              />
            </div>
          </form>
        </div>
      </Modal>
    </>
  );
}
