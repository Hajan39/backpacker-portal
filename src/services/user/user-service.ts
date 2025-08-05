import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../settings/firebase';
import type {
  CreateUserProfileData,
  UpdateUserProfileData,
  UserProfile,
} from '../../types/user';

const USERS_COLLECTION = 'users';

export const UserService = {
  async createProfile(
    uid: string,
    email: string,
    data: CreateUserProfileData
  ): Promise<UserProfile> {
    const now = new Date();
    const profileData: UserProfile = {
      uid,
      email,
      ...data,
      createdAt: now,
      updatedAt: now,
    };

    const userRef = doc(db, USERS_COLLECTION, uid);
    await setDoc(userRef, {
      ...profileData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return profileData;
  },

  async getProfile(uid: string): Promise<UserProfile | null> {
    try {
      const userRef = doc(db, USERS_COLLECTION, uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const data = userSnap.data();
        return {
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as UserProfile;
      }

      return null;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      throw new Error('Failed to fetch user profile');
    }
  },

  async updateProfile(uid: string, data: UpdateUserProfileData): Promise<void> {
    try {
      const userRef = doc(db, USERS_COLLECTION, uid);
      await updateDoc(userRef, {
        ...data,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw new Error('Failed to update user profile');
    }
  },

  async deleteProfile(uid: string): Promise<void> {
    try {
      const userRef = doc(db, USERS_COLLECTION, uid);
      await deleteDoc(userRef);
    } catch (error) {
      console.error('Error deleting user profile:', error);
      throw new Error('Failed to delete user profile');
    }
  },

  async searchProfiles(searchTerm: string, limit = 10): Promise<UserProfile[]> {
    try {
      const usersRef = collection(db, USERS_COLLECTION);
      const q = query(
        usersRef,
        where('isPublic', '==', true)
        // Note: For full text search, you'd typically use a search service like Algolia
        // This is a basic implementation
      );

      const querySnapshot = await getDocs(q);
      const profiles: UserProfile[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const profile = {
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as UserProfile;

        // Basic text matching
        if (
          profile.displayName
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          profile.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          profile.bio?.toLowerCase().includes(searchTerm.toLowerCase())
        ) {
          profiles.push(profile);
        }
      });

      return profiles.slice(0, limit);
    } catch (error) {
      console.error('Error searching profiles:', error);
      throw new Error('Failed to search profiles');
    }
  },

  async getPublicProfiles(limit = 20): Promise<UserProfile[]> {
    try {
      const usersRef = collection(db, USERS_COLLECTION);
      const q = query(usersRef, where('isPublic', '==', true));

      const querySnapshot = await getDocs(q);
      const profiles: UserProfile[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        profiles.push({
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as UserProfile);
      });

      return profiles.slice(0, limit);
    } catch (error) {
      console.error('Error fetching public profiles:', error);
      throw new Error('Failed to fetch public profiles');
    }
  },
};
