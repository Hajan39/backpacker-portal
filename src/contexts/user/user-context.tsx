import { UserService } from "@services/user/user-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useCallback, useContext } from "react";
import { useAuth } from "@/contexts/auth/auth-context";
import type { UpdateUserProfileData, UserProfile } from "@/types/user";

type UserContextType = {
  profile: UserProfile | null;
  loading: boolean;
  /** The profile could not be read; it may well exist. */
  failed: boolean;
  updateProfile: (data: UpdateUserProfileData) => Promise<void>;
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
    isError: failed,
    refetch: refetchProfile,
  } = useQuery<UserProfile | null, Error>({
    queryKey: ["user-profile", currentUser?.id],
    queryFn: async () => {
      if (!currentUser) {
        return null;
      }
      // Normally made when signing in, which can fail.
      return (
        (await UserService.getProfile(currentUser.id)) ??
        (await UserService.createFirstProfile(currentUser))
      );
    },
    // Only run query when session is ready AND user is authenticated
    enabled: isSessionReady && !!currentUser,
    staleTime: 1000 * 60 * 5, // 5 minutes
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

  const refreshProfile = useCallback(async () => {
    await refetchProfile();
  }, [refetchProfile]);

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

  // Derive loading state
  const loading = profileLoading || updateProfileMutation.isPending;

  const value: UserContextType = {
    profile,
    loading,
    failed,
    updateProfile,
    refreshProfile,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
