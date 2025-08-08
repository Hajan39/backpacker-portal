import type { FieldValue } from 'firebase/firestore';

// User types for profile management

export type UserRole = 'USER' | 'JOB_POSTER' | 'ADMIN';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  bio?: string;
  location?: string;
  nationality?: string;
  dateOfBirth?: string;
  profilePicture?: string;
  languages?: string[];
  interests?: string[];
  travelExperience?: 'beginner' | 'intermediate' | 'expert';
  socialMedia?: {
    instagram?: string;
    facebook?: string;
    linkedin?: string;
  };
  preferences?: {
    accommodation?: string[];
    workTypes?: string[];
    destinations?: string[];
  };
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLogin: FieldValue;
}

export interface CreateUserProfileData
  extends Omit<UserProfile, 'uid' | 'email' | 'createdAt' | 'updatedAt'> {}

export interface UpdateUserProfileData
  extends Partial<Omit<UserProfile, 'uid' | 'email' | 'createdAt'>> {}

export interface UserContextType {
  profile: UserProfile | null;
  loading: boolean;
  createProfile: (data: CreateUserProfileData) => Promise<void>;
  updateProfile: (data: UpdateUserProfileData) => Promise<void>;
  deleteProfile: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}
