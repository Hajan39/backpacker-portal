import type {
  AuthError,
  AuthResponse,
  AuthTokenResponsePassword,
  OAuthResponse,
  User,
} from "@supabase/supabase-js";
import { getStoredRef } from "@/services/referrals/referrals-service";
import { phone, siteOrigin } from "@/settings/platform";
import { supabase } from "@/settings/supabase";
import { getCaptchaToken } from "./captcha";
import { googleAddress } from "./google-sign-in";
import { noteGoogleStart } from "./google-start";

export const authService = {
  /**
   * Sign in with email and password
   */
  async signIn(
    email: string,
    password: string
  ): Promise<AuthTokenResponsePassword> {
    const result = await supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken: await getCaptchaToken() },
    });

    if (result.error) {
      console.error("Sign in error:", result.error);
    }

    return result;
  },

  /**
   * Sign up with email and password
   * Supabase automatically sends email verification
   */
  async signUp(email: string, password: string): Promise<AuthResponse> {
    const result = await supabase.auth.signUp({
      email,
      password,
      options: {
        captchaToken: await getCaptchaToken(),
        emailRedirectTo: `${siteOrigin()}/auth/callback`,
        data: {
          email_verified: false,
          // The e-mail may be confirmed on another device.
          invited_by: getStoredRef(),
          // Chooses the language of the e-mails in supabase/templates.
          language: document.documentElement.lang,
        },
      },
    });

    if (result.error) {
      console.error("Sign up error:", result.error);
    }

    return result;
  },

  /**
   * Sign in with Google OAuth
   */
  async signInWithGoogle(): Promise<Pick<OAuthResponse, "error">> {
    if (phone) {
      noteGoogleStart();
      const { signInWithGoogleInBrowser } = await phone.google();
      return signInWithGoogleInBrowser();
    }
    const address = await googleAddress();
    if (address) {
      window.location.assign(address);
      return { error: null };
    }
    noteGoogleStart();
    const result = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${siteOrigin()}/auth/callback`,
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
      },
    });

    if (result.error) {
      console.error("Google sign in error:", result.error);
    }

    return result;
  },

  /**
   * Sign out current user
   */
  async logout(): Promise<{ error: AuthError | null }> {
    const result = await supabase.auth.signOut();

    if (result.error) {
      console.error("Sign out error:", result.error);
    }

    return result;
  },

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(
    email: string
  ): Promise<{ error: AuthError | null }> {
    const result = await supabase.auth.resetPasswordForEmail(email, {
      captchaToken: await getCaptchaToken(),
      redirectTo: `${siteOrigin()}/auth/reset-password`,
    });

    if (result.error) {
      console.error("Password reset error:", result.error);
    }

    return result;
  },

  /**
   * Send a code to sign in. Nobody learns from it whether there is an account:
   * the terms are accepted at registration, so the code makes none.
   */
  async sendSignInCode(email: string): Promise<{ error: AuthError | null }> {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        captchaToken: await getCaptchaToken(),
        shouldCreateUser: false,
      },
    });
    return { error: error?.code === "otp_disabled" ? null : error };
  },

  /** Sign in with the code from that e-mail. It works once. */
  async signInWithCode(
    email: string,
    token: string
  ): Promise<{ error: AuthError | null }> {
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    });
    return { error };
  },

  /**
   * Update user password (for password reset flow)
   */
  async updatePassword(
    newPassword: string
  ): Promise<{ error: AuthError | null }> {
    const result = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (result.error) {
      console.error("Update password error:", result.error);
    }

    return result;
  },

  /**
   * The sign-in e-mails come from Supabase, which knows only what is saved with
   * the account. Accounts made with Google start without a language.
   */
  async saveMailLanguage(user: User, language: string): Promise<void> {
    if (user.user_metadata.language === language) {
      return;
    }
    const { error } = await supabase.auth.updateUser({ data: { language } });
    if (error) {
      console.warn("Failed to save the language of sign-in e-mails:", error);
    }
  },

  /**
   * Get current session
   */
  async getSession() {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) {
      console.error("Get session error:", error);
      return null;
    }

    return session;
  },

  /**
   * Check if user's email is verified
   */
  isEmailVerified(user: User | null): boolean {
    if (!user) {
      return false;
    }
    return user.email_confirmed_at !== null;
  },

  /**
   * Refresh session
   */
  async refreshSession() {
    const {
      data: { session },
      error,
    } = await supabase.auth.refreshSession();

    if (error) {
      console.error("Refresh session error:", error);
      return null;
    }

    return session;
  },

  /**
   * Resend email verification
   */
  async resendEmailVerification(
    email: string
  ): Promise<{ error: AuthError | null }> {
    const result = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        captchaToken: await getCaptchaToken(),
        emailRedirectTo: `${siteOrigin()}/auth/callback`,
      },
    });

    if (result.error) {
      console.error("Resend verification error:", result.error);
    }

    return result;
  },
};
