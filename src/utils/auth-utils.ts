import type { User } from "@supabase/supabase-js";
import type { UserProfile, UserRole } from "@/types/user";

/**
 * Role checking utilities for authorization
 */
export class AuthorizationError extends Error {
  constructor(message = "Insufficient permissions") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * Check if user has required role
 */
export const hasRole = (
  userProfile: UserProfile | null,
  requiredRole: UserRole
): boolean => {
  if (!userProfile) {
    return false;
  }

  // ADMIN has access to everything
  if (userProfile.role === "ADMIN") {
    return true;
  }

  return userProfile.role === requiredRole;
};

/**
 * Check if user has any of the required roles
 */
export const hasAnyRole = (
  userProfile: UserProfile | null,
  roles: UserRole[]
): boolean => {
  if (!userProfile) {
    return false;
  }

  // ADMIN has access to everything
  if (userProfile.role === "ADMIN") {
    return true;
  }

  return roles.includes(userProfile.role as UserRole);
};

/**
 * Require user to have specific role, throws AuthorizationError if not
 */
export const requireRole = (
  userProfile: UserProfile | null,
  requiredRole: UserRole
): void => {
  if (!hasRole(userProfile, requiredRole)) {
    throw new AuthorizationError(`Role '${requiredRole}' required`);
  }
};

/**
 * Require user to have any of the specified roles
 */
export const requireAnyRole = (
  userProfile: UserProfile | null,
  roles: UserRole[]
): void => {
  if (!hasAnyRole(userProfile, roles)) {
    throw new AuthorizationError(`One of roles [${roles.join(", ")}] required`);
  }
};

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
 * Check if user can view content (authenticated or not)
 * Unauthenticated users can only view basic content
 */
export const canViewContent = (
  user: User | null,
  contentType: "jobs" | "vehicles" | "community" | "feedback" | "travel"
): boolean => {
  // Unauthenticated users can only view jobs, vehicles, and travel
  if (!isAuthenticated(user)) {
    return (
      contentType === "jobs" ||
      contentType === "vehicles" ||
      contentType === "travel"
    );
  }

  // Authenticated users can view everything
  return true;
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
 * Check if user can access travel planning features
 * Unauthenticated users can view travel plans but cannot create them
 */
export const canAccessTravel = (): boolean => {
  return true; // Everyone can access travel features
};

/**
 * Check if user can create travel plans
 * Only authenticated users can create travel plans
 */
export const canCreateTravel = (user: User | null): boolean =>
  isAuthenticated(user);

/**
 * Check if user can interact with content
 * Unauthenticated users cannot interact
 */
export const canInteract = (user: User | null): boolean =>
  isAuthenticated(user);

/**
 * Check if user can create content
 * Unauthenticated users cannot create anything
 */
export const canCreate = (user: User | null): boolean => isAuthenticated(user);

/**
 * Check if user can respond to content
 * Unauthenticated users cannot respond
 */
export const canRespond = (user: User | null): boolean => isAuthenticated(user);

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
