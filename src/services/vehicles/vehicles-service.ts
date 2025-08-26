import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  type DocumentData,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  type QueryDocumentSnapshot,
  query,
  serverTimestamp,
  type UpdateData,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/settings/firebase';
import type {
  CreateVehicleData,
  CreateVehicleListingData,
  UpdateVehicleData,
  UpdateVehicleListingData,
  Vehicle,
  VehicleListing,
  VehicleTransfer,
} from '@/types/vehicles';
// import type { UserProfile } from '@/types/user';
import { AuthorizationError, requireAuthentication } from '@/utils/auth-utils';
import { apiCache, createCacheKey } from '@/utils/cache';

const COLLECTIONS = {
  VEHICLES: 'vehicles',
  LISTINGS: 'vehicleListings',
  TRANSFERS: 'vehicleTransfers',
} as const;

const docToVehicle = (
  document: QueryDocumentSnapshot<DocumentData, DocumentData>
): Vehicle => ({
  id: document.id,
  ...(document.data() as Omit<Vehicle, 'id'>),
});

const docToListing = (
  document: QueryDocumentSnapshot<DocumentData, DocumentData>
): VehicleListing => ({
  id: document.id,
  ...(document.data() as Omit<VehicleListing, 'id'>),
});

export const VehiclesService = {
  // Vehicles CRUD
  async getMyVehicles(currentUser: User | null): Promise<Vehicle[]> {
    requireAuthentication(currentUser);
    const vehiclesRef = collection(db, COLLECTIONS.VEHICLES);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    // Use a simple filter to avoid requiring composite indexes
    const q = query(vehiclesRef, where('ownerId', '==', currentUser.uid));
    const snapshot = await getDocs(q);
    // Sort client-side by createdAt desc if present
    return snapshot.docs.map(docToVehicle).sort((a, b) => {
      const aTime =
        (a.createdAt as unknown as { toMillis?: () => number })?.toMillis?.() ??
        0;
      const bTime =
        (b.createdAt as unknown as { toMillis?: () => number })?.toMillis?.() ??
        0;
      return bTime - aTime;
    });
  },

  async getPublicVehicles(): Promise<Vehicle[]> {
    const cacheKey = createCacheKey('vehicles', 'public');
    const cached = apiCache.get<Vehicle[]>(cacheKey);

    if (cached) {
      return cached;
    }

    const vehiclesRef = collection(db, COLLECTIONS.VEHICLES);
    const q = query(
      vehiclesRef,
      where('visibility', '==', 'PUBLIC'),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const vehicles = snapshot.docs.map(docToVehicle);

    // Cache for 2 minutes
    apiCache.set(cacheKey, vehicles, 2 * 60 * 1000);
    return vehicles;
  },

  async getVehicleById(vehicleId: string): Promise<Vehicle> {
    const cacheKey = createCacheKey('vehicles', 'by-id', vehicleId);
    const cached = apiCache.get<Vehicle>(cacheKey);

    if (cached !== null) {
      return cached;
    }

    const ref = doc(db, COLLECTIONS.VEHICLES, vehicleId);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      throw new Error('Vehicle not found');
    }

    const vehicle = { id: snap.id, ...(snap.data() as Omit<Vehicle, 'id'>) };

    // Cache for 5 minutes
    apiCache.set(cacheKey, vehicle, 5 * 60 * 1000);
    return vehicle;
  },

  async createVehicle(
    data: CreateVehicleData,
    currentUser: User | null
  ): Promise<Vehicle> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    const vehiclesRef = collection(db, COLLECTIONS.VEHICLES);
    const firestoreData = {
      ownerId: currentUser.uid,
      title: data.title,
      make: data.make,
      model: data.model,
      year: data.year,
      mileageKm: data.mileageKm,
      description: data.description,
      location: data.location,
      photos: data.photos || [],
      equipment: data.equipment || [],
      condition: data.condition || 'GOOD',
      inspectionValidUntil: data.inspectionValidUntil || '',
      inspectionsNotes: data.inspectionsNotes || '',
      visibility: data.visibility || 'PRIVATE',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    } satisfies Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'> & {
      createdAt: unknown;
      updatedAt: unknown;
    };

    const docRef = await addDoc(vehiclesRef, firestoreData);
    const createdDoc = await getDoc(docRef);
    if (!createdDoc.exists()) {
      throw new Error('Failed to create vehicle');
    }

    // Invalidate caches
    apiCache.delete(createCacheKey('vehicles', 'public'));
    apiCache.delete(createCacheKey('vehicles', 'user', currentUser.uid));

    return { id: createdDoc.id, ...(createdDoc.data() as Omit<Vehicle, 'id'>) };
  },

  async updateVehicle(
    vehicleId: string,
    data: UpdateVehicleData,
    currentUser: User | null
  ): Promise<Vehicle> {
    requireAuthentication(currentUser);
    const ref = doc(db, COLLECTIONS.VEHICLES, vehicleId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      throw new Error('Vehicle not found');
    }
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    if (existing.data().ownerId !== currentUser.uid) {
      throw new AuthorizationError('Only owner can update vehicle');
    }

    const update: UpdateData<Vehicle> = {
      updatedAt: serverTimestamp(),
    } as unknown as UpdateData<Vehicle>;
    if (data.title !== undefined) {
      update.title = data.title as unknown as Vehicle['title'];
    }
    if (data.make !== undefined) {
      update.make = data.make as unknown as Vehicle['make'];
    }
    if (data.model !== undefined) {
      update.model = data.model as unknown as Vehicle['model'];
    }
    if (data.year !== undefined) {
      update.year = data.year as unknown as Vehicle['year'];
    }
    if (data.mileageKm !== undefined) {
      update.mileageKm = data.mileageKm as unknown as Vehicle['mileageKm'];
    }
    if (data.description !== undefined) {
      update.description =
        data.description as unknown as Vehicle['description'];
    }
    if (data.location !== undefined) {
      update.location = data.location as unknown as Vehicle['location'];
    }
    if (data.photos !== undefined) {
      update.photos = data.photos as unknown as Vehicle['photos'];
    }
    if (data.equipment !== undefined) {
      update.equipment = data.equipment as unknown as Vehicle['equipment'];
    }
    if (data.condition !== undefined) {
      update.condition = data.condition as unknown as Vehicle['condition'];
    }
    if (data.inspectionValidUntil !== undefined) {
      update.inspectionValidUntil =
        data.inspectionValidUntil as unknown as Vehicle['inspectionValidUntil'];
    }
    if (data.inspectionsNotes !== undefined) {
      update.inspectionsNotes =
        data.inspectionsNotes as unknown as Vehicle['inspectionsNotes'];
    }
    if (data.visibility !== undefined) {
      update.visibility = data.visibility as unknown as Vehicle['visibility'];
    }

    await updateDoc(ref, update);
    const updated = await getDoc(ref);
    return { id: updated.id, ...(updated.data() as Omit<Vehicle, 'id'>) };
  },

  async deleteVehicle(
    vehicleId: string,
    currentUser: User | null
  ): Promise<void> {
    requireAuthentication(currentUser);
    const ref = doc(db, COLLECTIONS.VEHICLES, vehicleId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      return;
    }
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    if (existing.data().ownerId !== currentUser.uid) {
      throw new AuthorizationError('Only owner can delete vehicle');
    }
    await deleteDoc(ref);
  },

  // Listings
  async createListing(
    data: CreateVehicleListingData,
    currentUser: User | null
  ): Promise<VehicleListing> {
    requireAuthentication(currentUser);
    // Verify vehicle ownership
    const vehicleRef = doc(db, COLLECTIONS.VEHICLES, data.vehicleId);
    const vehicleDoc = await getDoc(vehicleRef);
    if (!vehicleDoc.exists()) {
      throw new Error('Vehicle not found');
    }
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    if (vehicleDoc.data().ownerId !== currentUser.uid) {
      throw new AuthorizationError('Only owner can list vehicle');
    }

    const listingsRef = collection(db, COLLECTIONS.LISTINGS);
    const firestoreData = {
      vehicleId: data.vehicleId,
      sellerId: currentUser.uid,
      price: data.price,
      currency: data.currency,
      status: 'ACTIVE',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    } satisfies Omit<VehicleListing, 'id' | 'createdAt' | 'updatedAt'> & {
      createdAt: unknown;
      updatedAt: unknown;
    };

    const docRef = await addDoc(listingsRef, firestoreData);
    const createdDoc = await getDoc(docRef);
    if (!createdDoc.exists()) {
      throw new Error('Failed to create listing');
    }
    return {
      id: createdDoc.id,
      ...(createdDoc.data() as Omit<VehicleListing, 'id'>),
    };
  },

  async updateListing(
    listingId: string,
    data: UpdateVehicleListingData,
    currentUser: User | null
  ): Promise<VehicleListing> {
    requireAuthentication(currentUser);
    const ref = doc(db, COLLECTIONS.LISTINGS, listingId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      throw new Error('Listing not found');
    }
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    if (existing.data().sellerId !== currentUser.uid) {
      throw new AuthorizationError('Only seller can update listing');
    }

    const listingUpdate: UpdateData<VehicleListing> = {
      updatedAt: serverTimestamp(),
    } as unknown as UpdateData<VehicleListing>;
    if (data.price !== undefined) {
      listingUpdate.price = data.price as unknown as VehicleListing['price'];
    }
    if (data.currency !== undefined) {
      listingUpdate.currency =
        data.currency as unknown as VehicleListing['currency'];
    }
    if (data.status !== undefined) {
      listingUpdate.status = data.status as unknown as VehicleListing['status'];
    }
    if (data.buyerId !== undefined) {
      listingUpdate.buyerId =
        data.buyerId as unknown as VehicleListing['buyerId'];
    }
    if (data.transferId !== undefined) {
      listingUpdate.transferId =
        data.transferId as unknown as VehicleListing['transferId'];
    }

    await updateDoc(ref, listingUpdate);
    const updated = await getDoc(ref);
    return {
      id: updated.id,
      ...(updated.data() as Omit<VehicleListing, 'id'>),
    };
  },

  async getActiveListings(): Promise<VehicleListing[]> {
    const listingsRef = collection(db, COLLECTIONS.LISTINGS);
    // Avoid composite index requirement; sort client-side
    const q = query(listingsRef, where('status', '==', 'ACTIVE'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(docToListing).sort((a, b) => {
      const aTime =
        (a.createdAt as unknown as { toMillis?: () => number })?.toMillis?.() ??
        0;
      const bTime =
        (b.createdAt as unknown as { toMillis?: () => number })?.toMillis?.() ??
        0;
      return bTime - aTime;
    });
  },

  async getActiveListingsWithVehicles(): Promise<
    { listing: VehicleListing; vehicle: Vehicle }[]
  > {
    const cacheKey = createCacheKey(
      'vehicles',
      'active-listings-with-vehicles'
    );
    const cached =
      apiCache.get<{ listing: VehicleListing; vehicle: Vehicle }[]>(cacheKey);

    if (cached) {
      return cached;
    }

    // Get all active listings
    const listings = await this.getActiveListings();

    if (listings.length === 0) {
      return [];
    }

    // Get all vehicle IDs from listings
    const vehicleIds = [...new Set(listings.map((l) => l.vehicleId))];

    // Get all vehicles in one batch
    const vehiclesRef = collection(db, COLLECTIONS.VEHICLES);
    const vehicleDocs = await Promise.all(
      vehicleIds.map((id) => getDoc(doc(vehiclesRef, id)))
    );

    // Create a map of vehicle ID to vehicle
    const vehicleMap = new Map<string, Vehicle>();
    vehicleDocs.forEach((doc, index) => {
      if (doc.exists()) {
        const vehicle = { id: doc.id, ...(doc.data() as Omit<Vehicle, 'id'>) };
        vehicleMap.set(vehicleIds[index], vehicle);
      }
    });

    // Combine listings with vehicles
    const result = listings
      .map((listing) => {
        const vehicle = vehicleMap.get(listing.vehicleId);
        return vehicle ? { listing, vehicle } : null;
      })
      .filter(
        (item): item is { listing: VehicleListing; vehicle: Vehicle } =>
          item !== null
      )
      .sort((a, b) => {
        const aTime =
          (
            a.vehicle.createdAt as unknown as { toMillis?: () => number }
          )?.toMillis?.() ?? 0;
        const bTime =
          (
            b.vehicle.createdAt as unknown as { toMillis?: () => number }
          )?.toMillis?.() ?? 0;
        return bTime - aTime;
      });

    // Cache for 2 minutes
    apiCache.set(cacheKey, result, 2 * 60 * 1000);
    return result;
  },

  async getListingForVehicle(
    vehicleId: string,
    currentUser: User | null
  ): Promise<VehicleListing | null> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    const listingsRef = collection(db, COLLECTIONS.LISTINGS);
    const q = query(
      listingsRef,
      where('vehicleId', '==', vehicleId),
      where('sellerId', '==', currentUser.uid)
    );
    const snapshot = await getDocs(q);
    const listings = snapshot.docs.map(docToListing);
    if (listings.length === 0) {
      return null;
    }
    // Prefer the most recently created
    return listings.sort((a, b) => {
      const aTime =
        (a.createdAt as unknown as { toMillis?: () => number })?.toMillis?.() ??
        0;
      const bTime =
        (b.createdAt as unknown as { toMillis?: () => number })?.toMillis?.() ??
        0;
      return bTime - aTime;
    })[0];
  },

  // Transfer flow
  async initiateTransfer(
    listingId: string,
    buyerId: string,
    currentUser: User | null
  ): Promise<VehicleTransfer> {
    requireAuthentication(currentUser);
    const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
    const listingDoc = await getDoc(listingRef);
    if (!listingDoc.exists()) {
      throw new Error('Listing not found');
    }
    const listingData = listingDoc.data();
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    if (listingData.sellerId !== currentUser.uid) {
      throw new AuthorizationError('Only seller can initiate transfer');
    }
    if (listingData.status !== 'ACTIVE') {
      throw new Error('Listing is not active');
    }

    const transfersRef = collection(db, COLLECTIONS.TRANSFERS);
    const transferData = {
      listingId,
      vehicleId: listingData.vehicleId,
      sellerId: listingData.sellerId,
      buyerId,
      sellerConfirmed: false,
      buyerConfirmed: false,
      status: 'PENDING',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    } satisfies Omit<VehicleTransfer, 'id' | 'createdAt' | 'updatedAt'> & {
      createdAt: unknown;
      updatedAt: unknown;
    };

    const transferRef = await addDoc(transfersRef, transferData);
    // Link transfer to listing and mark listing as pending
    await updateDoc(listingRef, {
      status: 'PENDING_TRANSFER',
      buyerId,
      transferId: transferRef.id,
      updatedAt: serverTimestamp(),
    } satisfies UpdateData<VehicleListing>);

    const createdDoc = await getDoc(transferRef);
    return {
      id: createdDoc.id,
      ...(createdDoc.data() as Omit<VehicleTransfer, 'id'>),
    };
  },

  async confirmTransfer(
    transferId: string,
    actorUser: User | null
  ): Promise<VehicleTransfer> {
    requireAuthentication(actorUser);
    if (!actorUser) {
      throw new AuthorizationError('Authentication required');
    }
    const transferRef = doc(db, COLLECTIONS.TRANSFERS, transferId);
    const transferDoc = await getDoc(transferRef);
    if (!transferDoc.exists()) {
      throw new Error('Transfer not found');
    }
    const transfer = transferDoc.data();

    const isSeller = transfer.sellerId === actorUser.uid;
    const isBuyer = transfer.buyerId === actorUser.uid;
    if (!(isSeller || isBuyer)) {
      throw new AuthorizationError('Only participants can confirm transfer');
    }

    const update: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (isSeller) {
      update.sellerConfirmed = true;
    }
    if (isBuyer) {
      update.buyerConfirmed = true;
    }

    // If both confirmed, finalize: set COMPLETED, move vehicle ownership, mark listing SOLD
    const sellerHasConfirmed = Boolean(
      (update.sellerConfirmed as boolean | undefined) ??
        Boolean(transfer.sellerConfirmed)
    );
    const buyerHasConfirmed = Boolean(
      (update.buyerConfirmed as boolean | undefined) ??
        Boolean(transfer.buyerConfirmed)
    );
    const bothConfirmed = sellerHasConfirmed && buyerHasConfirmed;
    if (bothConfirmed) {
      update.status = 'COMPLETED';
      update.completedAt = serverTimestamp();

      // Reassign vehicle ownership
      const vehicleRef = doc(db, COLLECTIONS.VEHICLES, transfer.vehicleId);
      await updateDoc(vehicleRef, {
        ownerId: transfer.buyerId,
        updatedAt: serverTimestamp(),
      } as UpdateData<Vehicle>);

      // Mark listing sold
      const listingRef = doc(db, COLLECTIONS.LISTINGS, transfer.listingId);
      await updateDoc(listingRef, {
        status: 'SOLD',
        updatedAt: serverTimestamp(),
      } as UpdateData<VehicleListing>);
    }

    await updateDoc(transferRef, update as UpdateData<VehicleTransfer>);
    const updated = await getDoc(transferRef);
    return {
      id: updated.id,
      ...(updated.data() as Omit<VehicleTransfer, 'id'>),
    };
  },

  async cancelTransfer(
    transferId: string,
    actorUser: User | null
  ): Promise<VehicleTransfer> {
    requireAuthentication(actorUser);
    if (!actorUser) {
      throw new AuthorizationError('Authentication required');
    }
    const transferRef = doc(db, COLLECTIONS.TRANSFERS, transferId);
    const transferDoc = await getDoc(transferRef);
    if (!transferDoc.exists()) {
      throw new Error('Transfer not found');
    }
    const transfer = transferDoc.data();
    if (
      transfer.sellerId !== actorUser.uid &&
      transfer.buyerId !== actorUser.uid
    ) {
      throw new AuthorizationError('Only participants can cancel transfer');
    }

    // Restore listing to ACTIVE if pending
    const listingRef = doc(db, COLLECTIONS.LISTINGS, transfer.listingId);
    await updateDoc(listingRef, {
      status: 'ACTIVE',
      buyerId: null,
      transferId: null,
      updatedAt: serverTimestamp(),
    } as unknown as UpdateData<VehicleListing>);

    await updateDoc(transferRef, {
      status: 'CANCELLED',
      updatedAt: serverTimestamp(),
    } as UpdateData<VehicleTransfer>);
    const updated = await getDoc(transferRef);
    return {
      id: updated.id,
      ...(updated.data() as Omit<VehicleTransfer, 'id'>),
    };
  },
};
