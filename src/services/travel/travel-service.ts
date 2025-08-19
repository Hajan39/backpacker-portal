import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  type UpdateData,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../settings/firebase';
import type {
  CreateTravelPlanData,
  TravelPlan,
  UpdateTravelPlanData,
} from '../../types/travel';
import {
  AuthorizationError,
  requireAuthentication,
} from '../../utils/auth-utils';

const COLLECTION = 'travelPlans';

export const TravelService = {
  async getMyPlans(currentUser: User | null): Promise<TravelPlan[]> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    const plansRef = collection(db, COLLECTION);
    const q = query(
      plansRef,
      where('ownerId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TravelPlan, 'id'>),
    }));
  },

  async getPublicPlans(limitCount = 20): Promise<TravelPlan[]> {
    const plansRef = collection(db, COLLECTION);
    const q = query(
      plansRef,
      where('visibility', '==', 'PUBLIC'),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs
      .slice(0, limitCount)
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TravelPlan, 'id'>) }));
  },

  async getSharedWithMe(currentUser: User | null): Promise<TravelPlan[]> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    const plansRef = collection(db, COLLECTION);
    const q = query(
      plansRef,
      where('participantIds', 'array-contains', currentUser.uid),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TravelPlan, 'id'>),
    }));
  },

  async getById(id: string): Promise<TravelPlan | null> {
    const ref = doc(db, COLLECTION, id);
    const snap = await getDoc(ref);
    return snap.exists()
      ? { id: snap.id, ...(snap.data() as Omit<TravelPlan, 'id'>) }
      : null;
  },

  async createPlan(
    data: CreateTravelPlanData,
    currentUser: User | null
  ): Promise<TravelPlan> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    const plansRef = collection(db, COLLECTION);
    const firestoreData = {
      ownerId: currentUser.uid,
      title: data.title,
      startDate: data.startDate || undefined,
      endDate: data.endDate || undefined,
      destinations: data.destinations || [],
      notes: data.notes || '',
      participantIds: data.participantIds || [],
      itinerary: data.itinerary || [],
      visibility: data.visibility || 'PRIVATE',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    } satisfies Omit<TravelPlan, 'id' | 'createdAt' | 'updatedAt'> & {
      createdAt: unknown;
      updatedAt: unknown;
    };
    const created = await addDoc(plansRef, firestoreData);
    const snap = await getDoc(created);
    if (!snap.exists()) {
      throw new Error('Failed to create travel plan');
    }
    return { id: snap.id, ...(snap.data() as Omit<TravelPlan, 'id'>) };
  },

  async updatePlan(
    id: string,
    data: UpdateTravelPlanData,
    currentUser: User | null
  ): Promise<TravelPlan> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    const ref = doc(db, COLLECTION, id);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      throw new Error('Travel plan not found');
    }
    if (existing.data().ownerId !== currentUser.uid) {
      throw new AuthorizationError('Only owner can update plan');
    }

    const update: UpdateData<TravelPlan> = {
      updatedAt: serverTimestamp(),
    } as unknown as UpdateData<TravelPlan>;
    if (data.title !== undefined) {
      update.title = data.title as TravelPlan['title'];
    }
    if (data.startDate !== undefined) {
      update.startDate = data.startDate as TravelPlan['startDate'];
    }
    if (data.endDate !== undefined) {
      update.endDate = data.endDate as TravelPlan['endDate'];
    }
    if (data.destinations !== undefined) {
      update.destinations = data.destinations as TravelPlan['destinations'];
    }
    if (data.notes !== undefined) {
      update.notes = data.notes as TravelPlan['notes'];
    }
    if (data.participantIds !== undefined) {
      update.participantIds =
        data.participantIds as TravelPlan['participantIds'];
    }
    if (data.itinerary !== undefined) {
      update.itinerary = data.itinerary as TravelPlan['itinerary'];
    }
    if (data.visibility !== undefined) {
      update.visibility = data.visibility as TravelPlan['visibility'];
    }

    await updateDoc(ref, update);
    const snap = await getDoc(ref);
    return { id: snap.id, ...(snap.data() as Omit<TravelPlan, 'id'>) };
  },

  async deletePlan(id: string, currentUser: User | null): Promise<void> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }
    const ref = doc(db, COLLECTION, id);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      return;
    }
    if (existing.data().ownerId !== currentUser.uid) {
      throw new AuthorizationError('Only owner can delete plan');
    }
    await deleteDoc(ref);
  },
};
