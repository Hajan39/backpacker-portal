import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VehicleListing } from '../../../types/vehicles';
import VehicleListingManager from '../vehicle-listing-manager';

// Mock dependencies
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue: string) => {
      // Return Czech translations for tests
      const translations: Record<string, string> = {
        'vehicles.edit.listing': 'Prodejní inzerát',
        'vehicles.listModal.price': 'Cena',
        'vehicles.listModal.currency': 'Měna (ISO)',
        'vehicles.listModal.confirm': 'Vystavit',
        'vehicles.my.listing': 'Inzerát',
        'vehicles.my.takeOffSale': 'Stáhnout z prodeje',
        'vehicles.my.listForSale': 'Vystavit na prodej',
        'vehicles.my.listingStatus': 'Inzerát',
        'common.save': 'Uložit',
      };
      return translations[key] || defaultValue;
    },
  }),
}));

vi.mock('../../../contexts/auth/auth-context', () => ({
  useAuth: () => ({
    currentUser: { uid: 'test-user-id' },
  }),
}));

const mockUpdateListing = vi.hoisted(() => vi.fn());
const mockCreateListing = vi.hoisted(() => vi.fn());

vi.mock('../../../services/vehicles/vehicles-service', () => ({
  VehiclesService: {
    updateListing: mockUpdateListing,
    createListing: mockCreateListing,
  },
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>{children}</BrowserRouter>
);

describe('VehicleListingManager', () => {
  const mockOnListingChange = vi.fn();
  const mockListing: VehicleListing = {
    id: 'test-listing-id',
    vehicleId: 'test-vehicle-id',
    sellerId: 'test-user-id',
    price: 15_000,
    currency: 'EUR',
    status: 'ACTIVE',
    createdAt: {
      seconds: Math.floor(Date.now() / 1000),
      nanoseconds: 0,
      toDate: () => new Date(),
      toMillis: () => Date.now(),
      isEqual: () => false,
    } as any,
    updatedAt: {
      seconds: Math.floor(Date.now() / 1000),
      nanoseconds: 0,
      toDate: () => new Date(),
      toMillis: () => Date.now(),
      isEqual: () => false,
    } as any,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders correctly with existing listing', () => {
    render(
      <TestWrapper>
        <VehicleListingManager
          listing={mockListing}
          onListingChange={mockOnListingChange}
          vehicleId="test-vehicle-id"
        />
      </TestWrapper>
    );

    expect(screen.getByText('Prodejní inzerát')).toBeInTheDocument();
    expect(screen.getByDisplayValue('15000')).toBeInTheDocument();
    expect(screen.getByDisplayValue('EUR')).toBeInTheDocument();
    expect(screen.getByText('Inzerát: ACTIVE')).toBeInTheDocument();
    expect(screen.getByText('Stáhnout z prodeje')).toBeInTheDocument();
  });

  it('renders correctly without listing', () => {
    render(
      <TestWrapper>
        <VehicleListingManager
          listing={null}
          onListingChange={mockOnListingChange}
          vehicleId="test-vehicle-id"
        />
      </TestWrapper>
    );

    expect(screen.getByText('Prodejní inzerát')).toBeInTheDocument();
    expect(screen.getByDisplayValue('0')).toBeInTheDocument();
    expect(screen.getByDisplayValue('EUR')).toBeInTheDocument();
    expect(screen.getByText('Vystavit')).toBeInTheDocument();
  });

  it('renders inactive listing correctly', () => {
    const inactiveListing = { ...mockListing, status: 'CANCELLED' as const };

    render(
      <TestWrapper>
        <VehicleListingManager
          listing={inactiveListing}
          onListingChange={mockOnListingChange}
          vehicleId="test-vehicle-id"
        />
      </TestWrapper>
    );

    expect(screen.getByText('Vystavit na prodej')).toBeInTheDocument();
    expect(screen.queryByText('Stáhnout z prodeje')).not.toBeInTheDocument();
  });

  it('updates listing price and currency', async () => {
    const updatedListing = { ...mockListing, price: 20_000, currency: 'USD' };
    mockUpdateListing.mockResolvedValueOnce(updatedListing);

    render(
      <TestWrapper>
        <VehicleListingManager
          listing={mockListing}
          onListingChange={mockOnListingChange}
          vehicleId="test-vehicle-id"
        />
      </TestWrapper>
    );

    // Change price
    const priceInput = screen.getByDisplayValue('15000');
    fireEvent.change(priceInput, { target: { value: '20000' } });

    // Change currency
    const currencyInput = screen.getByDisplayValue('EUR');
    fireEvent.change(currencyInput, { target: { value: 'usd' } });

    // Save changes
    const saveButton = screen.getByText('Uložit');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(mockUpdateListing).toHaveBeenCalledWith(
        'test-listing-id',
        { price: 20_000, currency: 'USD' },
        { uid: 'test-user-id' }
      );
    });

    await waitFor(() => {
      expect(mockOnListingChange).toHaveBeenCalledWith(updatedListing);
    });
  });

  it('toggles listing status from active to cancelled', async () => {
    const cancelledListing = { ...mockListing, status: 'CANCELLED' };
    mockUpdateListing.mockResolvedValueOnce(cancelledListing);

    render(
      <TestWrapper>
        <VehicleListingManager
          listing={mockListing}
          onListingChange={mockOnListingChange}
          vehicleId="test-vehicle-id"
        />
      </TestWrapper>
    );

    const takeOffSaleButton = screen.getByText('Stáhnout z prodeje');
    fireEvent.click(takeOffSaleButton);

    await waitFor(() => {
      expect(mockUpdateListing).toHaveBeenCalledWith(
        'test-listing-id',
        { status: 'CANCELLED' },
        { uid: 'test-user-id' }
      );
    });

    await waitFor(() => {
      expect(mockOnListingChange).toHaveBeenCalledWith(cancelledListing);
    });
  });

  it('toggles listing status from cancelled to active', async () => {
    const inactiveListing = { ...mockListing, status: 'CANCELLED' as const };
    const activeListing = { ...mockListing, status: 'ACTIVE' };
    mockUpdateListing.mockResolvedValueOnce(activeListing);

    render(
      <TestWrapper>
        <VehicleListingManager
          listing={inactiveListing}
          onListingChange={mockOnListingChange}
          vehicleId="test-vehicle-id"
        />
      </TestWrapper>
    );

    const listForSaleButton = screen.getByText('Vystavit na prodej');
    fireEvent.click(listForSaleButton);

    await waitFor(() => {
      expect(mockUpdateListing).toHaveBeenCalledWith(
        'test-listing-id',
        { status: 'ACTIVE' },
        { uid: 'test-user-id' }
      );
    });

    await waitFor(() => {
      expect(mockOnListingChange).toHaveBeenCalledWith(activeListing);
    });
  });

  it('creates new listing', async () => {
    const newListing = { ...mockListing, id: 'new-listing-id' };
    mockCreateListing.mockResolvedValueOnce(newListing);

    render(
      <TestWrapper>
        <VehicleListingManager
          listing={null}
          onListingChange={mockOnListingChange}
          vehicleId="test-vehicle-id"
        />
      </TestWrapper>
    );

    // Set price and currency
    const priceInput = screen.getByDisplayValue('0');
    fireEvent.change(priceInput, { target: { value: '15000' } });

    const currencyInput = screen.getByDisplayValue('EUR');
    fireEvent.change(currencyInput, { target: { value: 'EUR' } });

    // Create listing
    const createButton = screen.getByText('Vystavit');
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(mockCreateListing).toHaveBeenCalledWith(
        {
          vehicleId: 'test-vehicle-id',
          price: 15_000,
          currency: 'EUR',
        },
        { uid: 'test-user-id' }
      );
    });

    await waitFor(() => {
      expect(mockOnListingChange).toHaveBeenCalledWith(newListing);
    });
  });

  it('handles errors gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockUpdateListing.mockRejectedValueOnce(new Error('Update failed'));

    render(
      <TestWrapper>
        <VehicleListingManager
          listing={mockListing}
          onListingChange={mockOnListingChange}
          vehicleId="test-vehicle-id"
        />
      </TestWrapper>
    );

    const saveButton = screen.getByText('Uložit');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to update listing:',
        expect.any(Error)
      );
    });

    expect(mockOnListingChange).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
