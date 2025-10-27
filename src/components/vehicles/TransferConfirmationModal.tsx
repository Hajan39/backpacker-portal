import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import Modal from '@/components/ui/modal';
import { useAuth } from '@/contexts/auth/auth-context';
import { useToast } from '@/contexts/toast/toast-context';
import { VehicleTransferService } from '@/services/vehicles/vehicle-transfer-service';
import type { Vehicle, VehicleTransfer } from '@/types/vehicles';

type TransferConfirmationModalProps = {
  transfer: VehicleTransfer;
  vehicle: Vehicle;
  onTransferConfirmed?: () => void;
  onTransferCancelled?: () => void;
  children: React.ReactNode;
};

export function TransferConfirmationModal({
  transfer,
  vehicle,
  onTransferConfirmed,
  onTransferCancelled,
  children,
}: TransferConfirmationModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { showSuccess, showError } = useToast();

  const isSeller = transfer.sellerId === currentUser?.uid;
  const isBuyer = transfer.buyerId === currentUser?.uid;
  const canConfirm = isSeller || isBuyer;

  const handleConfirm = async () => {
    if (!canConfirm) {
      return;
    }

    setIsLoading(true);
    try {
      await VehicleTransferService.confirmTransfer(transfer.id, currentUser);

      showSuccess(
        t('vehicles.confirmation.success.confirmed', 'Transfer Confirmed'),
        isSeller
          ? t(
              'vehicles.confirmation.success.confirmedSeller',
              'You have confirmed the vehicle transfer. Waiting for buyer confirmation.'
            )
          : t(
              'vehicles.confirmation.success.confirmedBuyer',
              'You have confirmed receipt of the vehicle. Waiting for seller confirmation.'
            )
      );

      setIsOpen(false);
      onTransferConfirmed?.();
    } catch (error) {
      console.error('Failed to confirm transfer:', error);
      showError(
        t(
          'vehicles.confirmation.error.confirmFailed',
          'Failed to confirm vehicle transfer.'
        ),
        error instanceof Error ? error.message : ''
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!canConfirm) {
      return;
    }

    setIsLoading(true);
    try {
      await VehicleTransferService.cancelTransfer(transfer.id, currentUser);

      showSuccess(
        t('vehicles.confirmation.success.cancelled', 'Transfer Cancelled'),
        t(
          'vehicles.confirmation.success.cancelledMessage',
          'The vehicle transfer has been successfully cancelled.'
        )
      );

      setIsOpen(false);
      onTransferCancelled?.();
    } catch (error) {
      console.error('Failed to cancel transfer:', error);
      showError(
        t(
          'vehicles.confirmation.error.cancelFailed',
          'Failed to cancel vehicle transfer.'
        ),
        error instanceof Error ? error.message : ''
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const getStatusText = () => {
    if (transfer.status === 'COMPLETED') {
      return t(
        'vehicles.confirmation.statusText.completed',
        'Transfer completed'
      );
    }
    if (transfer.status === 'CANCELLED') {
      return t(
        'vehicles.confirmation.statusText.cancelled',
        'Transfer cancelled'
      );
    }

    if (transfer.sellerConfirmed && transfer.buyerConfirmed) {
      return t(
        'vehicles.confirmation.statusText.bothConfirmed',
        'Both participants have confirmed the transfer. Waiting for completion.'
      );
    }
    if (transfer.sellerConfirmed) {
      return t(
        'vehicles.confirmation.statusText.sellerConfirmed',
        'Seller has confirmed the transfer. Waiting for buyer confirmation.'
      );
    }
    if (transfer.buyerConfirmed) {
      return t(
        'vehicles.confirmation.statusText.buyerConfirmed',
        'Buyer has confirmed the transfer. Waiting for seller confirmation.'
      );
    }
    return t(
      'vehicles.confirmation.statusText.waiting',
      'Waiting for confirmation from both parties.'
    );
  };

  const getActionButton = () => {
    if (transfer.status !== 'PENDING') {
      return null;
    }

    if (isSeller && !transfer.sellerConfirmed) {
      return (
        <Button
          disabled={isLoading}
          loading={isLoading}
          loadingText={t(
            'vehicles.confirmation.confirm.title',
            'Confirm Transfer'
          )}
          onClick={handleConfirm}
        >
          {t('vehicles.confirmation.confirm.title', 'Confirm Transfer')}
        </Button>
      );
    }

    if (isBuyer && !transfer.buyerConfirmed) {
      return (
        <Button
          disabled={isLoading}
          loading={isLoading}
          loadingText={t(
            'vehicles.confirmation.confirm.receive.title',
            'Confirm Receipt'
          )}
          onClick={handleConfirm}
        >
          {t('vehicles.confirmation.confirm.receive.title', 'Confirm Receipt')}
        </Button>
      );
    }

    return null;
  };

  const footer = (
    <div className="flex justify-end gap-3">
      {transfer.status === 'PENDING' && canConfirm && (
        <Button
          disabled={isLoading}
          onClick={handleCancel}
          type="button"
          variant="outline"
        >
          {t('vehicles.confirmation.cancel', 'Cancel Transfer')}
        </Button>
      )}
      <Button
        disabled={isLoading}
        onClick={handleClose}
        type="button"
        variant="outline"
      >
        {t('vehicles.confirmation.close', 'Close')}
      </Button>
      {getActionButton()}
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
        title={t('vehicles.confirmation.title', 'Vehicle Transfer Details')}
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h3 className="mb-2 font-semibold text-gray-900">
              {vehicle.title}
            </h3>
            <p className="text-gray-600 text-sm">
              {vehicle.make} {vehicle.model} ({vehicle.year})
            </p>
            <p className="text-gray-600 text-sm">
              {t('vehicles.detail.mileage', 'Mileage')}:{' '}
              {vehicle.mileageKm.toLocaleString()} km
            </p>
            <p className="text-gray-600 text-sm">
              {t('vehicles.form.location', 'Location')}: {vehicle.location}
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <h4 className="mb-2 font-medium text-gray-900">
                {t('vehicles.confirmation.status', 'Transfer Status')}
              </h4>
              <p className="text-gray-600 text-sm">{getStatusText()}</p>
            </div>

            <div>
              <h4 className="mb-2 font-medium text-gray-900">
                {t('vehicles.confirmation.participants', 'Participants')}
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {t('vehicles.confirmation.labels.seller', 'Seller:')}
                  </span>
                  <span className="font-medium">
                    {transfer.sellerId === currentUser?.uid
                      ? t('vehicles.confirmation.labels.you', 'You')
                      : t(
                          'vehicles.confirmation.labels.seller',
                          'Seller:'
                        ).replace(':', '')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {t('vehicles.confirmation.labels.buyer', 'Buyer:')}
                  </span>
                  <span className="font-medium">
                    {transfer.buyerId === currentUser?.uid
                      ? t('vehicles.confirmation.labels.you', 'You')
                      : transfer.buyerEmail}
                  </span>
                </div>
              </div>
            </div>

            {transfer.status === 'PENDING' && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                <p className="text-blue-800 text-sm">
                  {isSeller
                    ? t(
                        'vehicles.confirmation.confirm.description',
                        'Confirm that you want to transfer the vehicle to the buyer.'
                      )
                    : t(
                        'vehicles.confirmation.confirm.receive.description',
                        'Confirm that you want to receive the vehicle from the seller.'
                      )}
                </p>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
