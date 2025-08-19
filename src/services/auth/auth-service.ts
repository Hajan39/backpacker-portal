import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
  type UserCredential,
} from 'firebase/auth';
import { auth } from '../../settings/firebase';
import { withAuthRetry } from '../../utils/retry';

export const authService = {
  async signIn(email: string, password: string): Promise<UserCredential> {
    return await withAuthRetry(() =>
      signInWithEmailAndPassword(auth, email, password)
    );
  },

  async signUp(email: string, password: string): Promise<UserCredential> {
    return await withAuthRetry(() =>
      createUserWithEmailAndPassword(auth, email, password)
    );
  },

  async signInWithGoogle(): Promise<UserCredential> {
    const provider = new GoogleAuthProvider();
    return await withAuthRetry(() => signInWithPopup(auth, provider));
  },

  async logout(): Promise<void> {
    return await withAuthRetry(() => signOut(auth));
  },

  getCurrentUser(): User | null {
    return auth.currentUser;
  },
};
