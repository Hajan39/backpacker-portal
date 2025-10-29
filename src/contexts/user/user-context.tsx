import { UserService } from '@services/user/user-service';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type {
  CreateUserProfileData,
  UpdateUserProfileData,
  UserProfile,
} from '@/types/user';
import { useAuth } from '../auth/auth-context';

type UserContextType = {
  profile: UserProfile | null;
  loading: boolean;
  createProfile: (data: CreateUserProfileData) => Promise<void>;
  updateProfile: (data: UpdateUserProfileData) => Promise<void>;
  deleteProfile: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

type UserProviderProps = {
  children: ReactNode;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  const { currentUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshProfile = useCallback(async () => {
    if (!currentUser) {
      return;
    }

    setLoading(true);
    try {
      const userProfile = await UserService.getProfile(currentUser.id);
      setProfile(userProfile);
    } catch (error) {
      console.error('Failed to load user profile:', error);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      refreshProfile();
    } else {
      setProfile(null);
    }
  }, [currentUser, refreshProfile]);

  const createProfile = async (data: CreateUserProfileData) => {
    if (!currentUser?.email) {
      throw new Error('No authenticated user found');
    }

    setLoading(true);
    try {
      const newProfile = await UserService.createProfile(currentUser, data);
      setProfile(newProfile);
    } catch (error) {
      console.error('Failed to create user profile:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (data: UpdateUserProfileData) => {
    if (!currentUser) {
      throw new Error('No authenticated user found');
    }

    setLoading(true);
    try {
      // UserService.updateProfile now returns the updated profile
      const updatedProfile = await UserService.updateProfile(
        currentUser.id,
        data
      );
      setProfile(updatedProfile);
    } catch (error) {
      console.error('Failed to update user profile:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const deleteProfile = async () => {
    if (!currentUser) {
      throw new Error('No authenticated user found');
    }

    setLoading(true);
    try {
      await UserService.deleteProfile(currentUser.id);
      setProfile(null);
    } catch (error) {
      console.error('Failed to delete user profile:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const value: UserContextType = {
    profile,
    loading,
    createProfile,
    updateProfile,
    deleteProfile,
    refreshProfile,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
