import type { AuthError, User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { clearAllDrafts } from "@/hooks/use-draft";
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
/** The same object for the same data, so that nothing is loaded again. */
const isSame = (one: User | null, other: User | null) =>
  JSON.stringify(one) === JSON.stringify(other);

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

        const reportInvite = async () => {
          const { acceptInvite } = await import(
            "@/services/referrals/referrals-service"
          );
          await acceptInvite(user);
        };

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
          await reportInvite();

          return;
        }

        // Create a basic profile with minimal data
        const newProfile = await UserService.createFirstProfile(user);

        // Invalidate React Query cache for user profile
        queryClient.setQueryData(["user-profile", user.id], newProfile);
        queryClient.invalidateQueries({ queryKey: ["user-profile", user.id] });

        // The block of a deleted account waits for its address. A question that
        // is on its way was asked too early, and would be kept as the answer.
        const block = { queryKey: ["my-block", user.id] };
        await queryClient.cancelQueries(block);
        queryClient.invalidateQueries(block);

        await reportInvite();
      } catch (error) {
        console.error("Error ensuring user profile:", error);
        // Don't throw error - allow authentication to continue even if profile creation fails
      }
    },
    [queryClient]
  );

  const preparedFor = useRef<string | null>(null);
  const prepareMember = useCallback(
    async (user: User): Promise<void> => {
      await ensureUserProfile(user);
      try {
        // Cookie consents given before signing in.
        await gdprService.migrateLocalStorageToDatabase(user.id);
      } catch (error) {
        console.error("Failed to migrate cookie consents:", error);
      }
    },
    [ensureUserProfile]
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
        setCurrentUser((known) => (isSame(known, user) ? known : user));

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
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setCurrentUser((known) => (isSame(known, user) ? known : user));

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

      if (user) {
        // The browser says "signed in" on every return to the tab as well.
        if (preparedFor.current !== user.id) {
          preparedFor.current = user.id;
          // Later: calls to Supabase inside of this listener can lock it up.
          setTimeout(() => void prepareMember(user), 0);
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

        if (preparedFor.current) {
          preparedFor.current = null;
          // The next person at this computer must not see any of it.
          queryClient.removeQueries({ type: "inactive" });
          clearAllDrafts();
        }
        for (const key of [
          "user-profile",
          "conversations",
          "my-jobs",
          "member-overview",
        ]) {
          queryClient.removeQueries({ queryKey: [key] });
        }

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
  }, [prepareMember, queryClient]);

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
