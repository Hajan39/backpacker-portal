import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import type { User, AuthError } from '@supabase/supabase-js'
import { supabase } from '@/settings/supabase'
import { authService } from '@/services/auth/auth-service'
import { SentryUtils } from '@/settings/sentry'

// Types
type AuthContextType = {
  currentUser: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>
  signUp: (email: string, password: string) => Promise<{ error: AuthError | null }>
  signInWithGoogle: () => Promise<{ error: AuthError | null }>
  logout: () => Promise<{ error: AuthError | null }>
}

type AuthProviderProps = {
  children: ReactNode
}

// Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Custom hook
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Provider
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // Auth functions
  const signUp = async (email: string, password: string) => {
    const result = await authService.signUp(email, password)
    return { error: result.error }
  }

  const signIn = async (email: string, password: string) => {
    const result = await authService.signIn(email, password)
    return { error: result.error }
  }

  const signInWithGoogle = async () => {
    const result = await authService.signInWithGoogle()
    return { error: result.error }
  }

  const logout = async () => {
    const result = await authService.logout()
    return { error: result.error }
  }

  // Helper function to ensure user profile exists
  const ensureUserProfile = useCallback(async (user: User): Promise<void> => {
    try {
      // Import dynamically to avoid circular dependency
      const { UserService } = await import('@/services/user/user-service')

      console.log('Checking if user profile exists for:', user.id)

      // Check if profile already exists
      const existingProfile = await UserService.getProfile(user.id)

      if (existingProfile) {
        console.log('User profile already exists')
        // Update last login and avatar if changed from OAuth
        const updates: Record<string, string> = {
          last_login: new Date().toISOString(),
        }

        // Update profile picture if we have one from OAuth and it's different
        if (user.user_metadata?.avatar_url && user.user_metadata.avatar_url !== existingProfile.profile_picture) {
          updates.profile_picture = user.user_metadata.avatar_url
        }

        await UserService.updateProfile(user.id, updates)
        return
      }

      console.log('User profile does not exist, creating one...')

      // Create a basic profile with minimal data
      await UserService.createProfile(user, {
        email: user.email || '',
        name: user.user_metadata?.full_name || '',
        display_name: user.user_metadata?.full_name || '',
        first_name: user.user_metadata?.first_name || '',
        last_name: user.user_metadata?.last_name || '',
        bio: user.user_metadata?.bio || '',
        location: user.user_metadata?.location || '',
        nationality: user.user_metadata?.nationality || '',
        date_of_birth: user.user_metadata?.date_of_birth || '',
        profile_picture: user.user_metadata?.avatar_url || '',
        profile_data: {
          languages: [],
          interests: [],
          socialMedia: {},
          preferences: {},
        },
        travel_experience: 'beginner',
        is_visible_in_community: true,
        role: 'USER',
      })

      console.log('User profile created successfully')
    } catch (error) {
      console.error('Error ensuring user profile:', error)
      // Don't throw error - allow authentication to continue even if profile creation fails
    }
  }, [])

  // Listen for auth state changes
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setCurrentUser(session?.user ?? null)
      setLoading(false)
    })

    // Listen for changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const user = session?.user ?? null
      setCurrentUser(user)

      // If user is authenticated, ensure profile exists and set Sentry user context
      if (user) {
        await ensureUserProfile(user)

        // Set Sentry user context pro error tracking
        SentryUtils.setUser({
          id: user.id,
          email: user.email || undefined,
          username: user.user_metadata?.full_name || undefined,
        })

        // Add breadcrumb pro login
        SentryUtils.addBreadcrumb({
          message: 'User authenticated',
          category: 'auth',
          level: 'info',
        })
      } else {
        // Clear Sentry user context on logout
        SentryUtils.setUser({ id: 'anonymous' })

        // Add breadcrumb pro logout
        SentryUtils.addBreadcrumb({
          message: 'User logged out',
          category: 'auth',
          level: 'info',
        })
      }

      setLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [ensureUserProfile])

  const value: AuthContextType = {
    currentUser,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
