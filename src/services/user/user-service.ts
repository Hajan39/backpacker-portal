import type { User } from 'firebase/auth';
import {
  collection,
  type DocumentData,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  type UpdateData,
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

/**
 * Convert Firestore document to UserProfile object
 */
const firestoreToUserProfile = (
  docData: DocumentData,
  uid: string
): UserProfile => {
  return {
    uid,
    email: docData.email,
    role: docData.role || 'USER', // Default role is USER
    displayName: docData.displayName,
    firstName: docData.firstName,
    lastName: docData.lastName,
    bio: docData.bio,
    location: docData.location,
    nationality: docData.nationality,
    dateOfBirth: docData.dateOfBirth,
    profilePicture: docData.profilePicture,
    languages: docData.languages || [],
    interests: docData.interests || [],
    travelExperience: docData.travelExperience || 'beginner',
    socialMedia: docData.socialMedia || {},
    preferences: docData.preferences || {},
    isPublic: docData.isPublic ?? true,
    createdAt: docData.createdAt?.toDate() || new Date(),
    updatedAt: docData.updatedAt?.toDate() || new Date(),
    lastLogin: serverTimestamp(),
  };
};

export const UserService = {
  /**
   * Create user profile (called after user registration)
   */
  async createProfile(
    user: User,
    data: CreateUserProfileData
  ): Promise<UserProfile> {
    try {
      console.log('Creating user profile in Firestore:', user.uid);

      const userRef = doc(db, USERS_COLLECTION, user.uid);

      // Prepare data for Firestore
      const firestoreData = {
        email: user.email,
        role: data.role || 'USER', // Default role is USER
        displayName: data.displayName || user.displayName || '',
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        bio: data.bio || '',
        location: data.location || '',
        nationality: data.nationality || '',
        dateOfBirth: data.dateOfBirth || '',
        profilePicture: data.profilePicture || user.photoURL || '',
        languages: data.languages || [],
        interests: data.interests || [],
        travelExperience: data.travelExperience || 'beginner',
        socialMedia: data.socialMedia || {},
        preferences: data.preferences || {},
        isPublic: data.isPublic ?? true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(userRef, firestoreData);

      // Get the created document to return it
      const createdDoc = await getDoc(userRef);
      if (!createdDoc.exists()) {
        throw new Error('Failed to create user profile');
      }

      return firestoreToUserProfile(createdDoc.data(), user.uid);
    } catch (error) {
      console.error('Error creating user profile in Firestore:', error);
      throw new Error('Failed to create user profile');
    }
  },

  /**
   * Get user profile by UID
   */
  async getProfile(uid: string): Promise<UserProfile | null> {
    try {
      console.log('Getting user profile from Firestore:', uid);

      const userRef = doc(db, USERS_COLLECTION, uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        return firestoreToUserProfile(userSnap.data(), uid);
      }

      return null;
    } catch (error) {
      console.error('Error fetching user profile from Firestore:', error);
      throw new Error('Failed to fetch user profile');
    }
  },

  /**
   * Update user profile
   */
  async updateProfile(
    uid: string,
    data: UpdateUserProfileData
  ): Promise<UserProfile> {
    try {
      console.log('Updating user profile in Firestore:', uid, data);

      const userRef = doc(db, USERS_COLLECTION, uid);

      // Check if profile exists
      const existingDoc = await getDoc(userRef);
      if (!existingDoc.exists()) {
        throw new Error('User profile not found');
      }

      // Prepare update data for Firestore
      const firestoreUpdateData: UpdateData<UserProfile> = {
        updatedAt: serverTimestamp(),
      };

      // Only include fields that are being updated
      if (data.role !== undefined) {
        firestoreUpdateData.role = data.role;
      }
      if (data.displayName !== undefined) {
        firestoreUpdateData.displayName = data.displayName;
      }
      if (data.firstName !== undefined) {
        firestoreUpdateData.firstName = data.firstName;
      }
      if (data.lastName !== undefined) {
        firestoreUpdateData.lastName = data.lastName;
      }
      if (data.bio !== undefined) {
        firestoreUpdateData.bio = data.bio;
      }
      if (data.location !== undefined) {
        firestoreUpdateData.location = data.location;
      }
      if (data.nationality !== undefined) {
        firestoreUpdateData.nationality = data.nationality;
      }
      if (data.dateOfBirth !== undefined) {
        firestoreUpdateData.dateOfBirth = data.dateOfBirth;
      }
      if (data.profilePicture !== undefined) {
        firestoreUpdateData.profilePicture = data.profilePicture;
      }
      if (data.languages !== undefined) {
        firestoreUpdateData.languages = data.languages;
      }
      if (data.interests !== undefined) {
        firestoreUpdateData.interests = data.interests;
      }
      if (data.travelExperience !== undefined) {
        firestoreUpdateData.travelExperience = data.travelExperience;
      }
      if (data.socialMedia !== undefined) {
        firestoreUpdateData.socialMedia = data.socialMedia;
      }
      if (data.preferences !== undefined) {
        firestoreUpdateData.preferences = data.preferences;
      }
      if (data.isPublic !== undefined) {
        firestoreUpdateData.isPublic = data.isPublic;
      }

      await updateDoc(userRef, firestoreUpdateData);

      // Get updated document
      const updatedDoc = await getDoc(userRef);
      if (!updatedDoc.exists()) {
        throw new Error('Failed to update user profile');
      }

      return firestoreToUserProfile(updatedDoc.data(), uid);
    } catch (error) {
      console.error('Error updating user profile in Firestore:', error);
      throw new Error('Failed to update user profile');
    }
  },

  /**
   * Delete user profile (soft delete - marks as deleted)
   */
  async deleteProfile(uid: string): Promise<void> {
    try {
      console.log('Deleting user profile from Firestore:', uid);

      const userRef = doc(db, USERS_COLLECTION, uid);

      // Check if profile exists first
      const existingDoc = await getDoc(userRef);
      if (!existingDoc.exists()) {
        throw new Error('User profile not found');
      }

      // For now, we'll just mark as deleted rather than actually deleting
      // This preserves data integrity for jobs that reference this user
      await updateDoc(userRef, {
        isPublic: false,
        updatedAt: serverTimestamp(),
        deletedAt: serverTimestamp(),
      });

      console.log('User profile marked as deleted in Firestore');
    } catch (error) {
      console.error('Error deleting user profile from Firestore:', error);
      throw new Error('Failed to delete user profile');
    }
  },

  /**
   * Search user profiles by term
   */
  async searchProfiles(searchTerm: string, limit = 10): Promise<UserProfile[]> {
    try {
      console.log('Searching user profiles in Firestore:', searchTerm);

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
        const profile = firestoreToUserProfile(doc.data(), doc.id);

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
      console.error('Error searching profiles in Firestore:', error);
      throw new Error('Failed to search profiles');
    }
  },

  /**
   * Get public user profiles
   */
  async getPublicProfiles(limit = 20): Promise<UserProfile[]> {
    try {
      console.log('Getting public user profiles from Firestore');

      const usersRef = collection(db, USERS_COLLECTION);
      const q = query(usersRef, where('isPublic', '==', true));

      const querySnapshot = await getDocs(q);
      const profiles: UserProfile[] = [];

      querySnapshot.forEach((doc) => {
        profiles.push(firestoreToUserProfile(doc.data(), doc.id));
      });

      return profiles.slice(0, limit);
    } catch (error) {
      console.error('Error fetching public profiles from Firestore:', error);
      throw new Error('Failed to fetch public profiles');
    }
  },
};
