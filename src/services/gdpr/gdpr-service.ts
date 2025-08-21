import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../settings/firebase';
import type {
  ConsentType,
  DataRequest,
  DataRequestStatus,
  GDPRComplianceConfig,
  GDPRConsent,
  PrivacySettings,
} from '../../types/gdpr';
import { withFirebaseRetry } from '../../utils/retry';

export class GDPRService {
  private readonly consentCollection = 'gdpr_consents';
  private readonly privacySettingsCollection = 'privacy_settings';
  private readonly dataRequestsCollection = 'data_requests';
  private readonly configCollection = 'gdpr_config';

  /**
   * Save user consent
   */
  async saveConsent(
    consent: Omit<GDPRConsent, 'id' | 'grantedAt' | 'revokedAt'>
  ): Promise<string> {
    try {
      console.log('Saving consent:', consent);
      const consentData = {
        ...consent,
        grantedAt: consent.granted ? serverTimestamp() : undefined,
        revokedAt: consent.granted ? undefined : serverTimestamp(),
      };

      const docRef = await withFirebaseRetry(() =>
        addDoc(collection(db, this.consentCollection), consentData)
      );

      console.log('Consent saved successfully:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('Failed to save consent:', error);
      throw error;
    }
  }

  /**
   * Get user consent history
   */
  async getUserConsents(userId: string): Promise<GDPRConsent[]> {
    const q = query(
      collection(db, this.consentCollection),
      where('userId', '==', userId),
      orderBy('grantedAt', 'desc')
    );

    const querySnapshot = await withFirebaseRetry(() => getDocs(q));
    const consents: GDPRConsent[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      consents.push({
        id: doc.id,
        ...data,
        grantedAt: data.grantedAt?.toDate(),
        revokedAt: data.revokedAt?.toDate(),
      } as GDPRConsent);
    });

    return consents;
  }

  /**
   * Check if user has given consent for specific type
   */
  async hasConsent(userId: string, consentType: ConsentType): Promise<boolean> {
    const q = query(
      collection(db, this.consentCollection),
      where('userId', '==', userId),
      where('consentType', '==', consentType),
      where('granted', '==', true),
      limit(1)
    );

    const querySnapshot = await withFirebaseRetry(() => getDocs(q));
    return !querySnapshot.empty;
  }

  /**
   * Revoke user consent
   */
  async revokeConsent(userId: string, consentType: ConsentType): Promise<void> {
    const q = query(
      collection(db, this.consentCollection),
      where('userId', '==', userId),
      where('consentType', '==', consentType),
      where('granted', '==', true),
      limit(1)
    );

    const querySnapshot = await withFirebaseRetry(() => getDocs(q));

    if (!querySnapshot.empty) {
      const docRef = doc(db, this.consentCollection, querySnapshot.docs[0].id);
      await withFirebaseRetry(() =>
        updateDoc(docRef, {
          granted: false,
          revokedAt: serverTimestamp(),
        })
      );
    }
  }

  /**
   * Save privacy settings
   */
  async savePrivacySettings(
    settings: Omit<PrivacySettings, 'lastUpdated'>
  ): Promise<void> {
    try {
      console.log('Saving privacy settings:', settings);
      const docRef = doc(db, this.privacySettingsCollection, settings.userId);

      // Check if document exists
      const docSnap = await withFirebaseRetry(() => getDoc(docRef));

      if (docSnap.exists()) {
        console.log('Updating existing privacy settings document');
        // Update existing document
        await withFirebaseRetry(() =>
          updateDoc(docRef, {
            ...settings,
            lastUpdated: serverTimestamp(),
          })
        );
      } else {
        console.log('Creating new privacy settings document');
        // Create new document
        await withFirebaseRetry(() =>
          setDoc(docRef, {
            ...settings,
            lastUpdated: serverTimestamp(),
          })
        );
      }
      console.log('Privacy settings saved successfully');
    } catch (error) {
      console.error('Failed to save privacy settings:', error);
      throw error;
    }
  }

  /**
   * Get user privacy settings
   */
  async getPrivacySettings(userId: string): Promise<PrivacySettings | null> {
    const docRef = doc(db, this.privacySettingsCollection, userId);
    const docSnap = await withFirebaseRetry(() => getDoc(docRef));

    if (!docSnap.exists()) {
      return null;
    }

    const data = docSnap.data();
    return {
      ...data,
      lastUpdated: data.lastUpdated?.toDate() || new Date(),
    } as PrivacySettings;
  }

  /**
   * Create data request
   */
  async createDataRequest(
    request: Omit<DataRequest, 'id' | 'status' | 'requestedAt'>
  ): Promise<string> {
    const requestData = {
      ...request,
      status: 'pending' as DataRequestStatus,
      requestedAt: serverTimestamp(),
    };

    const docRef = await withFirebaseRetry(() =>
      addDoc(collection(db, this.dataRequestsCollection), requestData)
    );

    return docRef.id;
  }

  /**
   * Get user data requests
   */
  async getUserDataRequests(userId: string): Promise<DataRequest[]> {
    const q = query(
      collection(db, this.dataRequestsCollection),
      where('userId', '==', userId),
      orderBy('requestedAt', 'desc')
    );

    const querySnapshot = await withFirebaseRetry(() => getDocs(q));
    const requests: DataRequest[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      requests.push({
        id: doc.id,
        ...data,
        requestedAt: data.requestedAt?.toDate() || new Date(),
        completedAt: data.completedAt?.toDate(),
      } as DataRequest);
    });

    return requests;
  }

  /**
   * Update data request status
   */
  async updateDataRequestStatus(
    requestId: string,
    status: DataRequestStatus
  ): Promise<void> {
    const docRef = doc(db, this.dataRequestsCollection, requestId);
    const updates: Partial<DataRequest> = { status };

    if (status === 'completed') {
      updates.completedAt = new Date();
    }

    await withFirebaseRetry(() => updateDoc(docRef, updates));
  }

  /**
   * Get GDPR configuration
   */
  async getGDPRConfig(): Promise<GDPRComplianceConfig | null> {
    const q = query(collection(db, this.configCollection), limit(1));
    const querySnapshot = await withFirebaseRetry(() => getDocs(q));

    if (querySnapshot.empty) {
      return null;
    }

    const doc = querySnapshot.docs[0];
    const data = doc.data();
    return {
      ...data,
    } as GDPRComplianceConfig;
  }

  /**
   * Export user data (GDPR compliance)
   */
  async exportUserData(userId: string): Promise<Record<string, unknown>> {
    // This would typically gather data from multiple collections
    // For now, we'll return a basic structure
    const consents = await this.getUserConsents(userId);
    const privacySettings = await this.getPrivacySettings(userId);
    const dataRequests = await this.getUserDataRequests(userId);

    return {
      userId,
      exportedAt: new Date().toISOString(),
      consents,
      privacySettings,
      dataRequests,
      // Note: In a real implementation, you'd also export:
      // - User profile data
      // - Posts/comments
      // - Activity logs
      // - etc.
    };
  }

  /**
   * Delete user data (GDPR compliance)
   */
  async deleteUserData(userId: string): Promise<void> {
    // This is a critical operation - should be handled carefully
    // In production, you might want to implement soft deletion first

    // Delete consents
    const consentsQuery = query(
      collection(db, this.consentCollection),
      where('userId', '==', userId)
    );
    const consentsSnapshot = await withFirebaseRetry(() =>
      getDocs(consentsQuery)
    );

    const deletePromises = consentsSnapshot.docs.map((docRef) =>
      deleteDoc(doc(db, this.consentCollection, docRef.id))
    );

    // Delete privacy settings
    const privacyDocRef = doc(db, this.privacySettingsCollection, userId);
    deletePromises.push(deleteDoc(privacyDocRef));

    // Delete data requests
    const requestsQuery = query(
      collection(db, this.dataRequestsCollection),
      where('userId', '==', userId)
    );
    const requestsSnapshot = await withFirebaseRetry(() =>
      getDocs(requestsQuery)
    );

    requestsSnapshot.docs.forEach((docRef) => {
      deletePromises.push(
        deleteDoc(doc(db, this.dataRequestsCollection, docRef.id))
      );
    });

    // Execute all deletions
    await Promise.all(deletePromises);

    // Note: In a real implementation, you'd also need to:
    // - Delete user profile
    // - Delete user posts/comments
    // - Delete user activity logs
    // - Handle related data in other collections
    // - Implement proper audit logging
  }

  /**
   * Get consent statistics (for admin purposes)
   */
  async getConsentStatistics(): Promise<
    Record<ConsentType, { granted: number; revoked: number }>
  > {
    const q = query(collection(db, this.consentCollection));
    const querySnapshot = await withFirebaseRetry(() => getDocs(q));

    const stats: Record<ConsentType, { granted: number; revoked: number }> = {
      essential: { granted: 0, revoked: 0 },
      functional: { granted: 0, revoked: 0 },
      analytics: { granted: 0, revoked: 0 },
      marketing: { granted: 0, revoked: 0 },
      third_party: { granted: 0, revoked: 0 },
      data_processing: { granted: 0, revoked: 0 },
      communication: { granted: 0, revoked: 0 },
      cookies: { granted: 0, revoked: 0 },
      privacy_policy: { granted: 0, revoked: 0 },
      terms_of_service: { granted: 0, revoked: 0 },
    };

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const consentType = data.consentType as ConsentType;
      if (stats[consentType]) {
        if (data.granted) {
          stats[consentType].granted++;
        } else {
          stats[consentType].revoked++;
        }
      }
    });

    return stats;
  }
}

export const gdprService = new GDPRService();
