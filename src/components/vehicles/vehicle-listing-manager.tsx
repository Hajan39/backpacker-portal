import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { VehiclesService } from '../../services/vehicles/vehicles-service';
import type { ListingStatus, VehicleListing } from '../../types/vehicles';
import { useAppForm } from '../forms/form-context';
import { Button } from '../ui/button';

type VehicleListingManagerProps = {
  vehicleId: string;
  listing: VehicleListing | null;
  onListingChange: (listing: VehicleListing | null) => void;
};

const VehicleListingManager: React.FC<VehicleListingManagerProps> = ({
  vehicleId,
  listing,
  onListingChange,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [listingPrice, setListingPrice] = useState<number>(listing?.price ?? 0);
  const [listingCurrency, setListingCurrency] = useState<string>(
    listing?.currency ?? 'EUR'
  );

  const form = useAppForm({
    defaultValues: {
      price: listingPrice,
      currency: listingCurrency,
    },
    onSubmit: () => {
      // This form is for display only, not submission
    },
  });

  const handleUpdateListing = async () => {
    if (!(currentUser && listing)) {
      return;
    }

    try {
      const updated = await VehiclesService.updateListing(
        listing.id,
        { price: listingPrice, currency: listingCurrency },
        currentUser
      );
      onListingChange(updated);
    } catch (error) {
      console.error('Failed to update listing:', error);
    }
  };

  const handleToggleListingStatus = async (newStatus: string) => {
    if (!(currentUser && listing)) {
      return;
    }

    try {
      const updated = await VehiclesService.updateListing(
        listing.id,
        { status: newStatus as ListingStatus },
        currentUser
      );
      onListingChange(updated);
    } catch (error) {
      console.error('Failed to update listing status:', error);
    }
  };

  const handleCreateListing = async () => {
    if (!currentUser) {
      return;
    }

    try {
      const created = await VehiclesService.createListing(
        {
          vehicleId,
          price: listingPrice,
          currency: listingCurrency,
        },
        currentUser
      );
      onListingChange(created);
    } catch (error) {
      console.error('Failed to create listing:', error);
    }
  };

  return (
    <div className="rounded-lg border border-primary-100 bg-white p-4 shadow-sm transition-colors hover:border-primary-200">
      <div className="mb-3 font-medium text-gray-900">
        {t('vehicles.edit.listing', 'Sale listing')}
      </div>
      {listing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <form.AppField name="price">
              {(field) => (
                <field.TextField
                  label={t('vehicles.listModal.price', 'Price')}
                  name="price"
                  onChange={(e) => setListingPrice(Number(e.target.value))}
                  type="number"
                  value={listingPrice}
                />
              )}
            </form.AppField>
            <form.AppField name="currency">
              {(field) => (
                <field.TextField
                  label={t('vehicles.listModal.currency', 'Currency (ISO)')}
                  name="currency"
                  onChange={(e) =>
                    setListingCurrency(e.target.value.toUpperCase())
                  }
                  value={listingCurrency}
                />
              )}
            </form.AppField>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded bg-primary-100 px-3 py-1 text-primary-800 text-sm">
              {t('vehicles.my.listing', 'Listing')}: {listing.status}
            </span>
            <Button onClick={handleUpdateListing} variant="outline">
              {t('common.save', 'Save')}
            </Button>
            {listing.status === 'ACTIVE' ? (
              <Button
                onClick={() => handleToggleListingStatus('CANCELLED')}
                variant="secondary"
              >
                {t('vehicles.my.takeOffSale', 'Remove from sale')}
              </Button>
            ) : (
              <Button onClick={() => handleToggleListingStatus('ACTIVE')}>
                {t('vehicles.my.listForSale', 'List for sale')}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <form.AppField name="price">
              {(field) => (
                <field.TextField
                  label={t('vehicles.listModal.price', 'Price')}
                  name="price"
                  onChange={(e) => setListingPrice(Number(e.target.value))}
                  type="number"
                  value={listingPrice}
                />
              )}
            </form.AppField>
            <form.AppField name="currency">
              {(field) => (
                <field.TextField
                  label={t('vehicles.listModal.currency', 'Currency (ISO)')}
                  name="currency"
                  onChange={(e) =>
                    setListingCurrency(e.target.value.toUpperCase())
                  }
                  value={listingCurrency}
                />
              )}
            </form.AppField>
          </div>
          <div>
            <Button onClick={handleCreateListing}>
              {t('vehicles.listModal.confirm', 'List')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VehicleListingManager;
