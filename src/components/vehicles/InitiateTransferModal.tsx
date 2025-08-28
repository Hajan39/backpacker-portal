import { useState } from 'react';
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
        'Převod iniciován',
        'Kupující byl notifikován o převodu vozidla.'
      );

      setBuyerEmail('');
      setIsOpen(false);
      onTransferInitiated?.();
    } catch (error) {
      console.error('Failed to initiate transfer:', error);
      showError(
        'Chyba',
        error instanceof Error
          ? error.message
          : 'Nepodařilo se iniciovat převod vozidla.'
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
        Zrušit
      </Button>
      <Button
        disabled={isLoading}
        form="transfer-form"
        loading={isLoading}
        loadingText="Iniciuji..."
        type="submit"
      >
        Iniciovat převod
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
        title="Iniciovat převod vozidla"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Zadejte email kupujícího pro převod vozidla "{vehicle.title}".
            Kupující bude notifikován a bude muset potvrdit převzetí.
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
