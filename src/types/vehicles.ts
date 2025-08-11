import type { Timestamp } from 'firebase/firestore';

export type VehicleVisibility = 'PRIVATE' | 'PUBLIC';

export interface Vehicle {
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
  condition?: VehicleCondition;
  inspectionValidUntil?: string; // ISO date: YYYY-MM-DD
  inspectionsNotes?: string;
  visibility: VehicleVisibility;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CreateVehicleData {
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
}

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

export interface VehicleListing {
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
}

export interface CreateVehicleListingData {
  vehicleId: string;
  price: number;
  currency: string;
}

export interface UpdateVehicleListingData
  extends Partial<
    Omit<
      VehicleListing,
      'id' | 'vehicleId' | 'sellerId' | 'createdAt' | 'updatedAt'
    >
  > {}

export type TransferStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export interface VehicleTransfer {
  id: string;
  listingId: string;
  vehicleId: string;
  sellerId: string;
  buyerId: string;
  sellerConfirmed: boolean;
  buyerConfirmed: boolean;
  status: TransferStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt?: Timestamp;
}
