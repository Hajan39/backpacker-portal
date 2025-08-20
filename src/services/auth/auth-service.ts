import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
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
    const credential = await withAuthRetry(() =>
      createUserWithEmailAndPassword(auth, email, password)
    );

    // Send email verification after successful signup
    if (credential.user) {
      await this.sendEmailVerification(credential.user);
    }

    return credential;
  },

  async signInWithGoogle(): Promise<UserCredential> {
    const provider = new GoogleAuthProvider();
    return await withAuthRetry(() => signInWithPopup(auth, provider));
  },

  async logout(): Promise<void> {
    return await withAuthRetry(() => signOut(auth));
  },

  async sendEmailVerification(user: User): Promise<void> {
    return await withAuthRetry(() => sendEmailVerification(user));
  },

  async sendPasswordResetEmail(email: string): Promise<void> {
    return await withAuthRetry(() => sendPasswordResetEmail(auth, email));
  },

  getCurrentUser(): User | null {
    return auth.currentUser;
  },

  isEmailVerified(): boolean {
    return auth.currentUser?.emailVerified ?? false;
  },
};
