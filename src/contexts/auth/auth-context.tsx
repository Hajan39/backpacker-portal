import type { AuthError, User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { trackStep } from "@/services/analytics/steps";
import { authService } from "@/services/auth/auth-service";
import { gdprService } from "@/services/gdpr/gdpr-service";
import { forgetPushOnSignOut } from "@/services/notifications/push-service";
import { SentryUtils } from "@/settings/sentry";
import { supabase } from "@/settings/supabase";

// Types
type AuthContextType = {
  currentUser: User | null;
  loading: boolean;
  isSessionReady: boolean; // true when session has been validated with Supabase
  error: string | null;
  signIn: (
    email: string,
    password: string
  ) => Promise<{ error: AuthError | null }>;
  signUp: (
    email: string,
    password: string
  ) => Promise<{ error: AuthError | null }>;
  signInWithGoogle: () => Promise<{ error: AuthError | null }>;
  logout: () => Promise<{ error: AuthError | null }>;
  clearError: () => void;
};

type AuthProviderProps = {
  children: ReactNode;
};

// Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Custom hook
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

// Provider
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const queryClient = useQueryClient();

  // Try to get initial user state from localStorage to prevent flicker
  const getInitialUserState = (): User | null => {
    try {
      const stored = localStorage.getItem("backpacker-portal-user-state");
      if (stored) {
        const parsed = JSON.parse(stored);
        // Only use cached state if it's recent (within last 5 minutes)
        const age = Date.now() - parsed.timestamp;
        if (age < 5 * 60 * 1000) {
          return parsed.user;
        }
      }
    } catch (error) {
      console.error("Failed to parse stored user state:", error);
    }
    return null;
  };

  const [currentUser, setCurrentUser] = useState<User | null>(
    getInitialUserState()
  );
  const [loading, setLoading] = useState(true);
  const [isSessionReady, setIsSessionReady] = useState(false); // true only after Supabase session validation
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  // Auth functions
  const signUp = async (email: string, password: string) => {
    clearError();
    try {
      const result = await authService.signUp(email, password);
      if (result.error) {
        setError("Failed to sign up. Please try again.");
      } else if (result.data.user?.identities?.length) {
        // An address that already has an account comes back without any.
        trackStep("sign_up", { method: "email" });
      }
      return { error: result.error };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign up failed";
      setError(message);
      return { error: err as AuthError };
    }
  };

  const signIn = async (email: string, password: string) => {
    clearError();
    try {
      const result = await authService.signIn(email, password);
      if (result.error) {
        setError("Invalid email or password.");
        return { error: result.error };
      }

      trackStep("login", { method: "email" });
      return { error: null };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign in failed";
      setError(message);
      return { error: err as AuthError };
    }
  };

  const signInWithGoogle = async () => {
    clearError();
    try {
      const result = await authService.signInWithGoogle();
      if (result.error) {
        setError("Google sign in failed. Please try again.");
      }
      return { error: result.error };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Google sign in failed";
      setError(message);
      return { error: err as AuthError };
    }
  };

  const logout = async () => {
    clearError();
    try {
      await forgetPushOnSignOut();
      const result = await authService.logout();
      if (result.error) {
        setError("Failed to sign out. Please try again.");
      }
      return { error: result.error };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign out failed";
      setError(message);
      return { error: err as AuthError };
    }
  };

  // Helper function to ensure user profile exists
  const ensureUserProfile = useCallback(
    async (user: User): Promise<void> => {
      try {
        // Import dynamically to avoid circular dependency
        const { UserService } = await import("@/services/user/user-service");

        // Check if profile already exists
        const existingProfile = await UserService.getProfile(user.id);

        if (existingProfile) {
          // Update last login
          const updates: Record<string, string> = {
            last_login: new Date().toISOString(),
          };

          // Only set profile picture from OAuth if user doesn't have one yet
          // This ensures custom uploaded photos are NOT overwritten by OAuth avatar
          if (
            !existingProfile.profile_picture &&
            user.user_metadata?.avatar_url
          ) {
            updates.profile_picture = user.user_metadata.avatar_url;
          }

          const updatedProfile = await UserService.updateProfile(
            user.id,
            updates
          );

          // Invalidate React Query cache for user profile
          queryClient.setQueryData(["user-profile", user.id], updatedProfile);
          queryClient.invalidateQueries({
            queryKey: ["user-profile", user.id],
          });

          return;
        }

        // Create a basic profile with minimal data
        const newProfile = await UserService.createProfile({
          email: user.email || "",
          name: user.user_metadata?.full_name || "",
          display_name: user.user_metadata?.full_name || "",
          first_name: user.user_metadata?.first_name || "",
          last_name: user.user_metadata?.last_name || "",
          bio: user.user_metadata?.bio || "",
          location: user.user_metadata?.location || "",
          nationality: user.user_metadata?.nationality || "",
          // A date column: "" would make the database reject the whole row.
          date_of_birth: user.user_metadata?.date_of_birth || null,
          profile_picture: user.user_metadata?.avatar_url || "",
          profile_data: {
            languages: [],
            interests: [],
            socialMedia: {},
            preferences: {},
          },
          travel_experience: "beginner",
          is_visible_in_community: true,
          role: "USER",
        });

        // Invalidate React Query cache for user profile
        queryClient.setQueryData(["user-profile", user.id], newProfile);
        queryClient.invalidateQueries({ queryKey: ["user-profile", user.id] });

        // Record referral attribution for this new user (best-effort,
        // must never block or fail signup).
        try {
          const { recordReferralForNewUser } = await import(
            "@/services/referrals/referrals-service"
          );
          await recordReferralForNewUser(user.id);
        } catch {
          // ignore — attribution is best-effort
        }
      } catch (error) {
        console.error("Error ensuring user profile:", error);
        // Don't throw error - allow authentication to continue even if profile creation fails
      } finally {
        // The block of a deleted account comes back with the new profile,
        // whoever created it, and the notice may have asked before that.
        queryClient.invalidateQueries({ queryKey: ["my-block", user.id] });
      }
    },
    [queryClient]
  );

  // Listen for auth state changes
  useEffect(() => {
    // Get initial session synchronously from storage first (faster)
    const getInitialSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const user = session?.user ?? null;
        setCurrentUser(user);

        // Store user state in localStorage for next page load
        if (user) {
          localStorage.setItem(
            "backpacker-portal-user-state",
            JSON.stringify({
              user,
              timestamp: Date.now(),
            })
          );
        } else {
          localStorage.removeItem("backpacker-portal-user-state");
        }

        setIsSessionReady(true); // Session has been validated with Supabase
        setLoading(false);
      } catch (error) {
        console.error("Error getting initial session:", error);
        localStorage.removeItem("backpacker-portal-user-state");
        setCurrentUser(null);
        setIsSessionReady(true); // Session validation complete (no valid session)
        setLoading(false);
      }
    };

    getInitialSession();

    // Listen for changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const user = session?.user ?? null;
      setCurrentUser(user);

      // Store user state in localStorage for next page load
      if (user) {
        localStorage.setItem(
          "backpacker-portal-user-state",
          JSON.stringify({
            user,
            timestamp: Date.now(),
          })
        );
      } else {
        localStorage.removeItem("backpacker-portal-user-state");
      }

      // If user is authenticated, ensure profile exists and set Sentry user context
      if (user) {
        await ensureUserProfile(user);

        // Migrate cookie consents from localStorage to database
        try {
          await gdprService.migrateLocalStorageToDatabase(user.id);
        } catch (error) {
          console.error("Failed to migrate cookie consents:", error);
        }

        // Set Sentry user context pro error tracking
        // The number is enough to find whom an error troubles.
        SentryUtils.setUser({ id: user.id });

        // Add breadcrumb pro login
        SentryUtils.addBreadcrumb({
          message: "User authenticated",
          category: "auth",
          level: "info",
        });
      } else {
        // Clear Sentry user context on logout
        SentryUtils.setUser({ id: "anonymous" });

        // Clear React Query cache for user profile on logout
        queryClient.removeQueries({ queryKey: ["user-profile"] });
        queryClient.removeQueries({ queryKey: ["conversations"] });
        queryClient.removeQueries({ queryKey: ["my-jobs"] });

        // Add breadcrumb pro logout
        SentryUtils.addBreadcrumb({
          message: "User logged out",
          category: "auth",
          level: "info",
        });
      }

      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [ensureUserProfile, queryClient]);

  const value: AuthContextType = {
    currentUser,
    loading,
    isSessionReady,
    error,
    signIn,
    signUp,
    signInWithGoogle,
    logout,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
