import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteField,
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
import { db } from '@/settings/firebase';
import type {
  TransferNotification,
  Vehicle,
  VehicleListing,
  VehicleTransfer,
} from '@/types/vehicles';
import { AuthorizationError, requireAuthentication } from '@/utils/auth-utils';

const COLLECTIONS = {
  VEHICLES: 'vehicles',
  LISTINGS: 'vehicleListings',
  TRANSFERS: 'vehicleTransfers',
  NOTIFICATIONS: 'transferNotifications',
} as const;

export const VehicleTransferService = {
  // Iniciování převodu
  async initiateTransfer(
    listingId: string,
    buyerEmail: string,
    currentUser: User | null
  ): Promise<VehicleTransfer> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }

    // Získáme listing
    const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
    const listingDoc = await getDoc(listingRef);
    if (!listingDoc.exists()) {
      throw new Error('Listing not found');
    }
    const listingData = listingDoc.data() as VehicleListing;

    // Kontrola oprávnění
    if (listingData.sellerId !== currentUser.uid) {
      throw new AuthorizationError('Only seller can initiate transfer');
    }
    if (listingData.status !== 'ACTIVE') {
      throw new Error('Listing is not active');
    }

    // Vytvoříme převod
    const transfersRef = collection(db, COLLECTIONS.TRANSFERS);
    const transferData = {
      listingId,
      vehicleId: listingData.vehicleId,
      sellerId: listingData.sellerId,
      buyerId: null,
      buyerEmail,
      sellerConfirmed: false,
      buyerConfirmed: false,
      status: 'PENDING' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const transferRef = await addDoc(transfersRef, transferData);

    // Aktualizujeme listing
    await updateDoc(listingRef, {
      status: 'PENDING_TRANSFER',
      buyerId: deleteField(),
      transferId: transferRef.id,
      updatedAt: serverTimestamp(),
    } satisfies UpdateData<VehicleListing>);

    // Notifikace pro kupujícího na základě emailu bude řešena po přiřazení účtu (buyerId)

    const createdDoc = await getDoc(transferRef);
    return {
      id: createdDoc.id,
      ...(createdDoc.data() as Omit<VehicleTransfer, 'id'>),
    };
  },

  // Potvrzení převodu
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
    const transfer = transferDoc.data() as VehicleTransfer;

    const isSeller = transfer.sellerId === actorUser.uid;
    const emailMatches =
      Boolean(actorUser.email) &&
      transfer.buyerEmail?.toLowerCase?.() === actorUser.email?.toLowerCase?.();
    const isBuyer = transfer.buyerId
      ? transfer.buyerId === actorUser.uid
      : emailMatches;
    if (!(isSeller || isBuyer)) {
      throw new AuthorizationError('Only participants can confirm transfer');
    }

    const update: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (isSeller) {
      update.sellerConfirmed = true;
    }
    if (isBuyer) {
      update.buyerConfirmed = true;
      // Pokud kupující ještě není přiřazen, přiřadíme jej na základě přihlášeného uživatele
      if (!transfer.buyerId) {
        update.buyerId = actorUser.uid;
      }
    }

    // Kontrola, zda jsou obě strany potvrzeny
    const sellerHasConfirmed = Boolean(
      (update.sellerConfirmed as boolean | undefined) ??
        Boolean(transfer.sellerConfirmed)
    );
    const buyerHasConfirmed = Boolean(
      (update.buyerConfirmed as boolean | undefined) ??
        Boolean(transfer.buyerConfirmed)
    );
    const finalBuyerId =
      (update.buyerId as string | undefined) ?? transfer.buyerId;
    const bothConfirmed =
      sellerHasConfirmed && buyerHasConfirmed && Boolean(finalBuyerId);

    if (bothConfirmed) {
      update.status = 'COMPLETED';
      update.completedAt = serverTimestamp();

      // Změníme majitele vozidla
      const vehicleRef = doc(db, COLLECTIONS.VEHICLES, transfer.vehicleId);
      await updateDoc(vehicleRef, {
        ownerId: finalBuyerId as string,
        updatedAt: serverTimestamp(),
      } satisfies UpdateData<Vehicle>);

      // Označíme listing jako prodaný
      const listingRef = doc(db, COLLECTIONS.LISTINGS, transfer.listingId);
      await updateDoc(listingRef, {
        status: 'SOLD',
        updatedAt: serverTimestamp(),
      } satisfies UpdateData<VehicleListing>);

      // Vytvoříme notifikace o dokončení
      await this.createTransferNotification(
        transferId,
        transfer.sellerId,
        'TRANSFER_COMPLETED',
        'Převod vozidla dokončen',
        'Vozidlo bylo úspěšně převedeno na nového majitele.',
        actorUser
      );

      if (finalBuyerId) {
        await this.createTransferNotification(
          transferId,
          finalBuyerId,
          'TRANSFER_COMPLETED',
          'Převod vozidla dokončen',
          'Vozidlo bylo úspěšně převedeno na vás.',
          actorUser
        );
      }
    } else {
      // Vytvoříme notifikaci o potvrzení
      const notificationUserId = isSeller
        ? ((finalBuyerId ?? transfer.buyerId) as string)
        : transfer.sellerId;
      const notificationTitle = isSeller
        ? 'Prodejce potvrdil převod'
        : 'Kupující potvrdil převod';
      const notificationMessage = isSeller
        ? 'Prodejce potvrdil převod vozidla. Čeká se na vaše potvrzení.'
        : 'Kupující potvrdil převod vozidla. Čeká se na potvrzení prodejce.';

      await this.createTransferNotification(
        transferId,
        notificationUserId,
        'TRANSFER_CONFIRMED',
        notificationTitle,
        notificationMessage,
        actorUser
      );
    }

    await updateDoc(transferRef, update as UpdateData<VehicleTransfer>);
    const updated = await getDoc(transferRef);
    return {
      id: updated.id,
      ...(updated.data() as Omit<VehicleTransfer, 'id'>),
    };
  },

  // Zrušení převodu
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
    const transfer = transferDoc.data() as VehicleTransfer;

    if (
      transfer.sellerId !== actorUser.uid &&
      transfer.buyerId !== actorUser.uid
    ) {
      throw new AuthorizationError('Only participants can cancel transfer');
    }

    // Obnovíme listing na ACTIVE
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
    } satisfies UpdateData<VehicleTransfer>);

    // Vytvoříme notifikace o zrušení
    const otherUserId =
      transfer.sellerId === actorUser.uid
        ? (transfer.buyerId as string)
        : transfer.sellerId;

    await this.createTransferNotification(
      transferId,
      otherUserId,
      'TRANSFER_CANCELLED',
      'Převod vozidla zrušen',
      'Převod vozidla byl zrušen druhou stranou.',
      actorUser
    );

    const updated = await getDoc(transferRef);
    return {
      id: updated.id,
      ...(updated.data() as Omit<VehicleTransfer, 'id'>),
    };
  },

  // Získání mých převodů
  async getMyTransfers(currentUser: User | null): Promise<VehicleTransfer[]> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }

    const transfersRef = collection(db, COLLECTIONS.TRANSFERS);
    const q = query(
      transfersRef,
      where('sellerId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<VehicleTransfer, 'id'>),
    }));
  },

  // Získání čekajících převodů pro kupujícího
  async getPendingTransfersForBuyer(
    buyerEmail: string
  ): Promise<VehicleTransfer[]> {
    const transfersRef = collection(db, COLLECTIONS.TRANSFERS);
    const q = query(
      transfersRef,
      where('buyerEmail', '==', buyerEmail),
      where('status', '==', 'PENDING'),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<VehicleTransfer, 'id'>),
    }));
  },

  // Získání převodu podle ID
  async getTransferById(
    transferId: string,
    currentUser: User | null
  ): Promise<VehicleTransfer> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }

    const transferRef = doc(db, COLLECTIONS.TRANSFERS, transferId);
    const transferDoc = await getDoc(transferRef);
    if (!transferDoc.exists()) {
      throw new Error('Transfer not found');
    }

    const transfer = transferDoc.data() as VehicleTransfer;
    if (
      transfer.sellerId !== currentUser.uid &&
      transfer.buyerId !== currentUser.uid
    ) {
      throw new AuthorizationError('Access denied');
    }

    return {
      id: transferDoc.id,
      ...(transfer as Omit<VehicleTransfer, 'id'>),
    };
  },

  // Vytvoření notifikace
  async createTransferNotification(
    transferId: string,
    userId: string,
    type: TransferNotification['type'],
    title: string,
    message: string,
    currentUser: User | null
  ): Promise<void> {
    if (!currentUser) {
      return;
    }

    const notificationsRef = collection(db, COLLECTIONS.NOTIFICATIONS);
    const notificationData = {
      transferId,
      userId,
      type,
      title,
      message,
      read: false,
      createdAt: serverTimestamp(),
    };

    await addDoc(notificationsRef, notificationData);
  },

  // Získání mých notifikací
  async getMyNotifications(
    currentUser: User | null
  ): Promise<TransferNotification[]> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }

    const notificationsRef = collection(db, COLLECTIONS.NOTIFICATIONS);
    const q = query(
      notificationsRef,
      where('userId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<TransferNotification, 'id'>),
    }));
  },

  // Označení notifikace jako přečtené
  async markNotificationAsRead(
    notificationId: string,
    currentUser: User | null
  ): Promise<void> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }

    const notificationRef = doc(db, COLLECTIONS.NOTIFICATIONS, notificationId);
    await updateDoc(notificationRef, {
      read: true,
      updatedAt: serverTimestamp(),
    });
  },
};
