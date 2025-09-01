import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import VehicleCard from '../vehicle-card';
import type { Vehicle, VehicleListing } from '@/types/vehicles';
import { canInteract } from '@/utils/auth-utils';

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue: string) => {
      const translations: Record<string, string> = {
        'vehicles.market.listing.status.active': 'Active',
        'vehicles.market.listing.status.pending': 'Pending',
        'vehicles.market.listing.status.sold': 'Sold',
        'vehicles.market.listing.status.cancelled': 'Cancelled',
        'vehicles.condition.excellent': 'Excellent',
        'vehicles.condition.good': 'Good',
        'vehicles.condition.fair': 'Fair',
        'vehicles.condition.needsAttention': 'Needs attention',
        'vehicles.market.listing.viewDetails': 'View Details',
        'vehicles.market.listing.loginRequired': 'Sign in to view details',
        'vehicles.card.price': 'Price',
      };
      return translations[key] || defaultValue;
    },
  }),
}));

// Mock @tanstack/react-router
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, ...props }: any) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

// Mock useAuth hook
vi.mock('@contexts/auth/auth-context', () => ({
  useAuth: () => ({
    currentUser: { uid: 'user-1', email: 'test@example.com' },
    signIn: vi.fn(),
    signOut: vi.fn(),
    signUp: vi.fn(),
  }),
}));

// Mock canInteract function
vi.mock('@/utils/auth-utils', () => ({
  canInteract: vi.fn(() => true),
}));

// Mock data
const mockVehicle: Vehicle = {
  id: 'vehicle-1',
  ownerId: 'user-1',
  title: 'Toyota Camper Van',
  make: 'Toyota',
  model: 'Camper',
  year: 2020,
  mileageKm: 50000,
  description: 'Perfect van for traveling around Europe',
  location: 'Prague, Czech Republic',
  photos: [
    'https://example.com/photo1.jpg',
    'https://example.com/photo2.jpg',
    'https://example.com/photo3.jpg',
  ],
  equipment: ['Kitchen', 'Bed', 'Solar Panel'],
  condition: 'EXCELLENT',
  visibility: 'PUBLIC',
  createdAt: { toDate: () => new Date('2023-01-01'), toMillis: () => 1672531200000 } as any,
  updatedAt: { toDate: () => new Date('2023-01-01'), toMillis: () => 1672531200000 } as any,
};

const mockListing: VehicleListing = {
  id: 'listing-1',
  vehicleId: 'vehicle-1',
  sellerId: 'user-1',
  price: 25000,
  currency: 'EUR',
  status: 'ACTIVE',
  createdAt: { toDate: () => new Date('2023-01-01'), toMillis: () => 1672531200000 } as any,
  updatedAt: { toDate: () => new Date('2023-01-01'), toMillis: () => 1672531200000 } as any,
};

describe('VehicleCard', () => {
  it('renders vehicle information correctly', () => {
    render(<VehicleCard vehicle={mockVehicle} listing={mockListing} />);

    expect(screen.getByText('Toyota Camper Van')).toBeInTheDocument();
    expect(screen.getByText('Toyota Camper')).toBeInTheDocument();
    expect(screen.getByText('2020')).toBeInTheDocument();
    expect(screen.getByText('50,000 km')).toBeInTheDocument();
    expect(screen.getByText('Prague, Czech Republic')).toBeInTheDocument();
    expect(screen.getByText('EUR 25,000')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Excellent')).toBeInTheDocument();
  });

  it('displays equipment tags', () => {
    render(<VehicleCard vehicle={mockVehicle} listing={mockListing} />);

    expect(screen.getByText('Kitchen')).toBeInTheDocument();
    expect(screen.getByText('Bed')).toBeInTheDocument();
    expect(screen.getByText('Solar Panel')).toBeInTheDocument();
  });

  it('shows additional photos count when there are more than 4 photos', () => {
    const vehicleWithManyPhotos = {
      ...mockVehicle,
      photos: [
        'https://example.com/photo1.jpg',
        'https://example.com/photo2.jpg',
        'https://example.com/photo3.jpg',
        'https://example.com/photo4.jpg',
        'https://example.com/photo5.jpg',
        'https://example.com/photo6.jpg',
      ],
    };

    render(<VehicleCard vehicle={vehicleWithManyPhotos} listing={mockListing} />);

    expect(screen.getByText('+2')).toBeInTheDocument();
  });

  it('displays vehicle without photos correctly', () => {
    const vehicleWithoutPhotos = {
      ...mockVehicle,
      photos: [],
    };

    render(<VehicleCard vehicle={vehicleWithoutPhotos} listing={mockListing} />);

    // Should show car icon placeholder, not an image
    expect(screen.queryByAltText('Toyota Camper Van')).not.toBeInTheDocument();
  });

  it('shows correct status badge colors', () => {
    const soldListing = { ...mockListing, status: 'SOLD' as const };

    render(<VehicleCard vehicle={mockVehicle} listing={soldListing} />);

    const statusBadge = screen.getByText('Sold');
    expect(statusBadge).toHaveClass('bg-gray-100', 'text-gray-800');
  });

  it('renders view details button for authenticated users', () => {
    render(<VehicleCard vehicle={mockVehicle} listing={mockListing} />);

    const viewButton = screen.getByRole('link', { name: /view details/i });
    expect(viewButton).toBeInTheDocument();
    expect(viewButton).toHaveAttribute('href', '/marketplace/vehicles/$vehicleId');
  });

  it('shows login required message for unauthenticated users', () => {
    // Mock canInteract to return false for this test
    vi.mocked(canInteract).mockReturnValue(false);

    render(<VehicleCard vehicle={mockVehicle} listing={mockListing} />);

    expect(screen.getByText(/sign in to view details/i)).toBeInTheDocument();
  });
});
