import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
  type UserCredential,
} from 'firebase/auth';
import { serverTimestamp } from 'firebase/firestore';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { UserService } from '../../services/user/user-service';
import { auth } from '../../settings/firebase';
import { SentryUtils } from '../../settings/sentry';

// Types
interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<UserCredential>;
  signUp: (email: string, password: string) => Promise<UserCredential>;
  signInWithGoogle: () => Promise<UserCredential>;
  logout: () => Promise<void>;
}

interface AuthProviderProps {
  children: ReactNode;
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
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Auth functions
  const signUp = (email: string, password: string): Promise<UserCredential> => {
    return createUserWithEmailAndPassword(auth, email, password);
  };

  const signIn = (email: string, password: string): Promise<UserCredential> => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const signInWithGoogle = (): Promise<UserCredential> => {
    const provider = new GoogleAuthProvider();
    return signInWithPopup(auth, provider);
  };

  const logout = (): Promise<void> => {
    return signOut(auth);
  };

  // Helper function to ensure user profile exists
  const ensureUserProfile = useCallback(async (user: User): Promise<void> => {
    try {
      console.log('Checking if user profile exists for:', user.uid);

      // Check if profile already exists
      const existingProfile = await UserService.getProfile(user.uid);

      if (existingProfile) {
        console.log('User profile already exists');
        await UserService.updateProfile(user.uid, {
          lastLogin: serverTimestamp(),
        });
        return;
      }

      console.log('User profile does not exist, creating one...');

      // Create a basic profile with minimal data
      await UserService.createProfile(user, {
        displayName: user.displayName || '',
        firstName: '',
        lastName: '',
        bio: '',
        location: '',
        nationality: '',
        dateOfBirth: '',
        profilePicture: user.photoURL || '',
        languages: [],
        interests: [],
        travelExperience: 'beginner',
        socialMedia: {},
        preferences: {},
        isPublic: true,
        role: 'USER',
        lastLogin: serverTimestamp(),
      });

      console.log('User profile created successfully');
    } catch (error) {
      console.error('Error ensuring user profile:', error);
      // Don't throw error - allow authentication to continue even if profile creation fails
    }
  }, []);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      // If user is authenticated, ensure profile exists and set Sentry user context
      if (user) {
        await ensureUserProfile(user);

        // Set Sentry user context pro error tracking
        SentryUtils.setUser({
          id: user.uid,
          email: user.email || undefined,
          username: user.displayName || undefined,
        });

        // Add breadcrumb pro login
        SentryUtils.addBreadcrumb({
          message: 'User authenticated',
          category: 'auth',
          level: 'info',
        });
      } else {
        // Clear Sentry user context on logout
        SentryUtils.setUser({ id: 'anonymous' });

        // Add breadcrumb pro logout
        SentryUtils.addBreadcrumb({
          message: 'User logged out',
          category: 'auth',
          level: 'info',
        });
      }

      setLoading(false);
    });

    return unsubscribe;
  }, [ensureUserProfile]);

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
      {!loading && children}
    </AuthContext.Provider>
  );
};
