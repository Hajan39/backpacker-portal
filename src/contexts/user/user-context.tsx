import { UserService } from "@services/user/user-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useCallback, useContext } from "react";
import type {
  CreateUserProfileData,
  UpdateUserProfileData,
  UserProfile,
} from "@/types/user";
import { useAuth } from "../auth/auth-context";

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
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
};

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  const { currentUser, isSessionReady } = useAuth();
  const queryClient = useQueryClient();

  // Query for user profile - only runs after session is validated with Supabase
  const {
    data: profile = null,
    isLoading: profileLoading,
    refetch: refetchProfile,
  } = useQuery<UserProfile | null, Error>({
    queryKey: ["user-profile", currentUser?.id],
    queryFn: async () => {
      if (!currentUser) {
        return null;
      }
      try {
        return await UserService.getProfile(currentUser.id);
      } catch (error) {
        // If profile doesn't exist, return null instead of throwing
        if (error instanceof Error && error.message.includes("not found")) {
          return null;
        }
        throw error;
      }
    },
    // Only run query when session is ready AND user is authenticated
    enabled: isSessionReady && !!currentUser,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Create profile mutation
  const createProfileMutation = useMutation({
    mutationFn: async ({
      data,
    }: {
      user: NonNullable<typeof currentUser>;
      data: CreateUserProfileData;
    }) => UserService.createProfile(data),
    onSuccess: (newProfile) => {
      // Update cache with new profile
      queryClient.setQueryData(["user-profile", currentUser?.id], newProfile);
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
    },
    onError: (error) => {
      console.error("Failed to create user profile:", error);
    },
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async ({
      userId,
      data,
    }: {
      userId: string;
      data: UpdateUserProfileData;
    }) => UserService.updateProfile(userId, data),
    onSuccess: (updatedProfile) => {
      // Update cache with updated profile
      queryClient.setQueryData(
        ["user-profile", currentUser?.id],
        updatedProfile
      );
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
    },
    onError: (error) => {
      console.error("Failed to update user profile:", error);
    },
  });

  // Delete profile mutation
  const deleteProfileMutation = useMutation({
    mutationFn: async (userId: string) => {
      await UserService.deleteProfile(userId);
    },
    onSuccess: () => {
      // Remove profile from cache
      queryClient.setQueryData(["user-profile", currentUser?.id], null);
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
    },
    onError: (error) => {
      console.error("Failed to delete user profile:", error);
    },
  });

  const refreshProfile = useCallback(async () => {
    await refetchProfile();
  }, [refetchProfile]);

  const createProfile = useCallback(
    async (data: CreateUserProfileData): Promise<void> => {
      if (!currentUser?.email) {
        throw new Error("No authenticated user found");
      }
      await createProfileMutation.mutateAsync({ user: currentUser, data });
    },
    [currentUser, createProfileMutation]
  );

  const updateProfile = useCallback(
    async (data: UpdateUserProfileData): Promise<void> => {
      if (!currentUser) {
        throw new Error("No authenticated user found");
      }
      await updateProfileMutation.mutateAsync({
        userId: currentUser.id,
        data,
      });
    },
    [currentUser, updateProfileMutation]
  );

  const deleteProfile = useCallback(async () => {
    if (!currentUser) {
      throw new Error("No authenticated user found");
    }
    await deleteProfileMutation.mutateAsync(currentUser.id);
  }, [currentUser, deleteProfileMutation]);

  // Derive loading state
  const loading =
    profileLoading ||
    createProfileMutation.isPending ||
    updateProfileMutation.isPending ||
    deleteProfileMutation.isPending;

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
