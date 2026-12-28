import { describe, expect, it } from "vitest";
import {
  AuthorizationError,
  isAuthenticated,
  requireAuthentication,
} from "../auth-utils";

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
