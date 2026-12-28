import type { User } from "@supabase/supabase-js";

/**
 * Somebody may not do this
 */
export class AuthorizationError extends Error {
  constructor(message = "Insufficient permissions") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * Check if user is authenticated
 */
export const isAuthenticated = (user: User | null): boolean => user !== null;

/**
 * Require user to be authenticated
 */
export const requireAuthentication = (user: User | null): void => {
  if (!isAuthenticated(user)) {
    throw new AuthorizationError("Authentication required");
  }
};

/**
 * Assert that the current user owns the entity or is an admin.
 * Throws AuthorizationError if neither condition holds.
 */
export function assertOwnership(
  authorId: string,
  currentUserId: string | undefined,
  userRole: string | undefined,
  entityType: string
): void {
  if (userRole === "ADMIN") {
    return;
  }
  if (currentUserId !== authorId) {
    throw new AuthorizationError(
      `You do not have permission to modify this ${entityType}`
    );
  }
}

/**
 * Check if user can access community features
 * Unauthenticated users cannot access community
 */
export const canAccessCommunity = (user: User | null): boolean =>
  isAuthenticated(user);

/**
 * Check if user can submit feedback
 * Unauthenticated users cannot submit feedback
 */
export const canSubmitFeedback = (user: User | null): boolean =>
  isAuthenticated(user);

/**
 * Check if user can access messenger/messages
 * Unauthenticated users cannot access messages
 */
export const canAccessMessenger = (user: User | null): boolean =>
  isAuthenticated(user);
