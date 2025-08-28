import type { Timestamp } from 'firebase/firestore';

export type VehicleVisibility = 'PRIVATE' | 'PUBLIC';

export type Vehicle = {
  id: string;
  ownerId: string;
  title: string;
  make: string;
  model: string;
  year: number;
  mileageKm: number;
  description: string;
  location: string;
  photos: string[];
  equipment?: string[];
  contactEmail?: string;
  condition?: VehicleCondition;
  inspectionValidUntil?: string; // ISO date: YYYY-MM-DD
  inspectionsNotes?: string;
  visibility: VehicleVisibility;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type CreateVehicleData = {
  title: string;
  make: string;
  model: string;
  year: number;
  mileageKm: number;
  description: string;
  location: string;
  photos?: string[];
  equipment?: string[];
  condition?: VehicleCondition;
  inspectionValidUntil?: string;
  inspectionsNotes?: string;
  visibility?: VehicleVisibility;
};

export interface UpdateVehicleData extends Partial<CreateVehicleData> {}

export type VehicleCondition =
  | 'EXCELLENT'
  | 'GOOD'
  | 'FAIR'
  | 'NEEDS_ATTENTION';

export type ListingStatus =
  | 'ACTIVE'
  | 'PENDING_TRANSFER'
  | 'SOLD'
  | 'CANCELLED';

export type VehicleListing = {
  id: string;
  vehicleId: string;
  sellerId: string;
  price: number;
  currency: string; // ISO 4217, e.g. "EUR", "USD", "CZK"
  status: ListingStatus;
  buyerId?: string;
  transferId?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type CreateVehicleListingData = {
  vehicleId: string;
  price: number;
  currency: string;
};

export interface UpdateVehicleListingData
  extends Partial<
    Omit<
      VehicleListing,
      'id' | 'vehicleId' | 'sellerId' | 'createdAt' | 'updatedAt'
    >
  > {}

export type TransferStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export type VehicleTransfer = {
  id: string;
  listingId: string;
  vehicleId: string;
  sellerId: string;
  buyerId?: string | null;
  buyerEmail: string; // Email kupujícího pro notifikace
  sellerConfirmed: boolean;
  buyerConfirmed: boolean;
  status: TransferStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt?: Timestamp;
};

export type CreateVehicleTransferData = {
  listingId: string;
  vehicleId: string;
  sellerId: string;
  buyerId?: string | null;
  buyerEmail: string;
};

export type TransferNotification = {
  id: string;
  transferId: string;
  userId: string;
  type:
    | 'TRANSFER_INITIATED'
    | 'TRANSFER_CONFIRMED'
    | 'TRANSFER_COMPLETED'
    | 'TRANSFER_CANCELLED';
  title: string;
  message: string;
  read: boolean;
  createdAt: Timestamp;
};
