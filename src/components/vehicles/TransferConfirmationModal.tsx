import { useState } from 'react';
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
        'Převod potvrzen',
        isSeller
          ? 'Potvrdili jste převod vozidla. Čeká se na potvrzení kupujícího.'
          : 'Potvrdili jste převzetí vozidla. Čeká se na potvrzení prodejce.'
      );

      setIsOpen(false);
      onTransferConfirmed?.();
    } catch (error) {
      console.error('Failed to confirm transfer:', error);
      showError(
        'Chyba',
        error instanceof Error
          ? error.message
          : 'Nepodařilo se potvrdit převod vozidla.'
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

      showSuccess('Převod zrušen', 'Převod vozidla byl úspěšně zrušen.');

      setIsOpen(false);
      onTransferCancelled?.();
    } catch (error) {
      console.error('Failed to cancel transfer:', error);
      showError(
        'Chyba',
        error instanceof Error
          ? error.message
          : 'Nepodařilo se zrušit převod vozidla.'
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
      return 'Převod byl dokončen';
    }
    if (transfer.status === 'CANCELLED') {
      return 'Převod byl zrušen';
    }

    if (transfer.sellerConfirmed && transfer.buyerConfirmed) {
      return 'Oba účastníci potvrdili převod. Čeká se na dokončení.';
    }
    if (transfer.sellerConfirmed) {
      return 'Prodejce potvrdil převod. Čeká se na potvrzení kupujícího.';
    }
    if (transfer.buyerConfirmed) {
      return 'Kupující potvrdil převod. Čeká se na potvrzení prodejce.';
    }
    return 'Čeká se na potvrzení obou stran.';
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
          loadingText="Potvrzuji..."
          onClick={handleConfirm}
        >
          Potvrdit převod
        </Button>
      );
    }

    if (isBuyer && !transfer.buyerConfirmed) {
      return (
        <Button
          disabled={isLoading}
          loading={isLoading}
          loadingText="Potvrzuji..."
          onClick={handleConfirm}
        >
          Potvrdit převzetí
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
          Zrušit převod
        </Button>
      )}
      <Button
        disabled={isLoading}
        onClick={handleClose}
        type="button"
        variant="outline"
      >
        Zavřít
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
        title="Detail převodu vozidla"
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
              Najeto: {vehicle.mileageKm.toLocaleString()} km
            </p>
            <p className="text-gray-600 text-sm">Lokace: {vehicle.location}</p>
          </div>

          <div className="space-y-3">
            <div>
              <h4 className="mb-2 font-medium text-gray-900">Stav převodu</h4>
              <p className="text-gray-600 text-sm">{getStatusText()}</p>
            </div>

            <div>
              <h4 className="mb-2 font-medium text-gray-900">Účastníci</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Prodejce:</span>
                  <span className="font-medium">
                    {transfer.sellerId === currentUser?.uid ? 'Vy' : 'Prodejce'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Kupující:</span>
                  <span className="font-medium">
                    {transfer.buyerId === currentUser?.uid
                      ? 'Vy'
                      : transfer.buyerEmail}
                  </span>
                </div>
              </div>
            </div>

            {transfer.status === 'PENDING' && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                <p className="text-blue-800 text-sm">
                  {isSeller
                    ? 'Potvrďte, že chcete převést vozidlo kupujícímu.'
                    : 'Potvrďte, že chcete převzít vozidlo od prodejce.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
