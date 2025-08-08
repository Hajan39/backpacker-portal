import type { User } from 'firebase/auth';
import type { UserProfile, UserRole } from '../types/user';

/**
 * Role checking utilities for authorization
 */
export class AuthorizationError extends Error {
  constructor(message = 'Insufficient permissions') {
    super(message);
    this.name = 'AuthorizationError';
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
  if (userProfile.role === 'ADMIN') {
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
  if (userProfile.role === 'ADMIN') {
    return true;
  }

  return roles.includes(userProfile.role);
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
    throw new AuthorizationError(`One of roles [${roles.join(', ')}] required`);
  }
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = (user: User | null): boolean => {
  return user !== null;
};

/**
 * Require user to be authenticated
 */
export const requireAuthentication = (user: User | null): void => {
  if (!isAuthenticated(user)) {
    throw new AuthorizationError('Authentication required');
  }
};
