import { describe, expect, it } from "vitest";
import type { UserProfile } from "@/types/user";
import {
  AuthorizationError,
  canViewContent,
  hasAnyRole,
  hasRole,
  isAuthenticated,
  requireAuthentication,
  requireAnyRole,
  requireRole,
} from "../auth-utils";

// Mock user profiles
const createMockProfile = (
  role: "USER" | "ADMIN" | "JOB_POSTER",
  id = "user-123"
): UserProfile =>
  ({
    id,
    role,
    email: "test@example.com",
    name: "Test User",
    display_name: "Test",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }) as UserProfile;

const adminProfile = createMockProfile("ADMIN");
const userProfile = createMockProfile("USER");
const jobPosterProfile = createMockProfile("JOB_POSTER");

// Mock Supabase user
const mockUser = {
  id: "user-123",
  email: "test@example.com",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
};

describe("Auth Utils", () => {
  describe("AuthorizationError", () => {
    it("creates error with default message", () => {
      const error = new AuthorizationError();
      expect(error.message).toBe("Insufficient permissions");
      expect(error.name).toBe("AuthorizationError");
    });

    it("creates error with custom message", () => {
      const error = new AuthorizationError("Custom message");
      expect(error.message).toBe("Custom message");
    });

    it("is instance of Error", () => {
      const error = new AuthorizationError();
      expect(error).toBeInstanceOf(Error);
    });
  });

  describe("hasRole", () => {
    it("returns false for null profile", () => {
      expect(hasRole(null, "USER")).toBe(false);
    });

    it("returns true when user has exact role", () => {
      expect(hasRole(userProfile, "USER")).toBe(true);
    });

    it("returns false when user does not have role", () => {
      expect(hasRole(userProfile, "ADMIN")).toBe(false);
    });

    it("ADMIN has access to all roles", () => {
      expect(hasRole(adminProfile, "USER")).toBe(true);
      expect(hasRole(adminProfile, "JOB_POSTER")).toBe(true);
      expect(hasRole(adminProfile, "ADMIN")).toBe(true);
    });

    it("JOB_POSTER only has JOB_POSTER role", () => {
      expect(hasRole(jobPosterProfile, "JOB_POSTER")).toBe(true);
      expect(hasRole(jobPosterProfile, "ADMIN")).toBe(false);
    });
  });

  describe("hasAnyRole", () => {
    it("returns false for null profile", () => {
      expect(hasAnyRole(null, ["USER", "ADMIN"])).toBe(false);
    });

    it("returns true when user has one of the roles", () => {
      expect(hasAnyRole(userProfile, ["USER", "ADMIN"])).toBe(true);
    });

    it("returns false when user has none of the roles", () => {
      expect(hasAnyRole(userProfile, ["ADMIN", "JOB_POSTER"])).toBe(false);
    });

    it("ADMIN has access to any role combination", () => {
      expect(hasAnyRole(adminProfile, ["USER"])).toBe(true);
      expect(hasAnyRole(adminProfile, ["JOB_POSTER", "USER"])).toBe(true);
    });

    it("handles empty roles array", () => {
      expect(hasAnyRole(userProfile, [])).toBe(false);
    });
  });

  describe("requireRole", () => {
    it("does not throw when user has role", () => {
      expect(() => requireRole(userProfile, "USER")).not.toThrow();
    });

    it("throws AuthorizationError when user lacks role", () => {
      expect(() => requireRole(userProfile, "ADMIN")).toThrow(
        AuthorizationError
      );
    });

    it("throws with descriptive message", () => {
      expect(() => requireRole(userProfile, "ADMIN")).toThrow(
        "Role 'ADMIN' required"
      );
    });

    it("ADMIN passes any role check", () => {
      expect(() => requireRole(adminProfile, "USER")).not.toThrow();
      expect(() => requireRole(adminProfile, "JOB_POSTER")).not.toThrow();
    });
  });

  describe("requireAnyRole", () => {
    it("does not throw when user has one of the roles", () => {
      expect(() =>
        requireAnyRole(userProfile, ["USER", "ADMIN"])
      ).not.toThrow();
    });

    it("throws when user has none of the roles", () => {
      expect(() =>
        requireAnyRole(userProfile, ["ADMIN", "JOB_POSTER"])
      ).toThrow(AuthorizationError);
    });

    it("throws with descriptive message listing roles", () => {
      expect(() =>
        requireAnyRole(userProfile, ["ADMIN", "JOB_POSTER"])
      ).toThrow("One of roles [ADMIN, JOB_POSTER] required");
    });
  });

  describe("canViewContent", () => {
    it("guests see jobs, vehicles and travel, members everything", () => {
      const kinds = ["jobs", "vehicles", "travel", "community", "feedback"] as const;
      expect(kinds.filter((kind) => canViewContent(null, kind))).toEqual([
        "jobs",
        "vehicles",
        "travel",
      ]);
      expect(kinds.every((kind) => canViewContent(mockUser, kind))).toBe(true);
    });
  });

  describe("isAuthenticated", () => {
    it("returns true for valid user", () => {
      expect(isAuthenticated(mockUser as any)).toBe(true);
    });

    it("returns false for null", () => {
      expect(isAuthenticated(null)).toBe(false);
    });
  });

  describe("requireAuthentication", () => {
    it("does not throw for authenticated user", () => {
      expect(() => requireAuthentication(mockUser as any)).not.toThrow();
    });

    it("throws AuthorizationError for null user", () => {
      expect(() => requireAuthentication(null)).toThrow(AuthorizationError);
    });

    it("throws with authentication message", () => {
      expect(() => requireAuthentication(null)).toThrow(
        "Authentication required"
      );
    });
  });
});
