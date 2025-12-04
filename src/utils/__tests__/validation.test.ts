import { describe, expect, it } from "vitest";
import {
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  EMAIL_REGEX,
  UPPERCASE_REGEX,
  LOWERCASE_REGEX,
  NUMBER_REGEX,
  SPECIAL_CHAR_REGEX,
} from "../validation";

describe("Validation Utils", () => {
  describe("EMAIL_REGEX", () => {
    it("matches valid emails", () => {
      expect(EMAIL_REGEX.test("test@example.com")).toBe(true);
      expect(EMAIL_REGEX.test("user.name@domain.org")).toBe(true);
      expect(EMAIL_REGEX.test("a@b.c")).toBe(true);
    });

    it("does not match invalid emails", () => {
      expect(EMAIL_REGEX.test("invalid")).toBe(false);
      expect(EMAIL_REGEX.test("@domain.com")).toBe(false);
      expect(EMAIL_REGEX.test("test@")).toBe(false);
    });
  });

  describe("Password regex patterns", () => {
    it("UPPERCASE_REGEX matches uppercase letters", () => {
      expect(UPPERCASE_REGEX.test("Hello")).toBe(true);
      expect(UPPERCASE_REGEX.test("hello")).toBe(false);
    });

    it("LOWERCASE_REGEX matches lowercase letters", () => {
      expect(LOWERCASE_REGEX.test("hello")).toBe(true);
      expect(LOWERCASE_REGEX.test("HELLO")).toBe(false);
    });

    it("NUMBER_REGEX matches numbers", () => {
      expect(NUMBER_REGEX.test("test123")).toBe(true);
      expect(NUMBER_REGEX.test("test")).toBe(false);
    });

    it("SPECIAL_CHAR_REGEX matches special characters", () => {
      expect(SPECIAL_CHAR_REGEX.test("test!")).toBe(true);
      expect(SPECIAL_CHAR_REGEX.test("test@")).toBe(true);
      expect(SPECIAL_CHAR_REGEX.test("test")).toBe(false);
    });
  });

  describe("validateEmail", () => {
    it("returns undefined for valid email", () => {
      expect(validateEmail("test@example.com")).toBeUndefined();
    });

    it("returns error for empty email", () => {
      expect(validateEmail("")).toBe("Email is required");
    });

    it("returns error for invalid email format", () => {
      expect(validateEmail("invalid")).toBe("Email is invalid");
    });

    it("returns error for email without domain", () => {
      expect(validateEmail("test@")).toBe("Email is invalid");
    });
  });

  describe("validatePassword", () => {
    const validPassword = "StrongPass1!";

    it("returns undefined for valid password", () => {
      expect(validatePassword(validPassword)).toBeUndefined();
    });

    it("returns error for empty password", () => {
      expect(validatePassword("")).toBe("Password is required");
    });

    it("returns error for short password", () => {
      expect(validatePassword("Aa1!")).toBe(
        "Password must be at least 8 characters"
      );
    });

    it("returns error for password without uppercase", () => {
      expect(validatePassword("password1!")).toBe(
        "Password must contain at least one uppercase letter"
      );
    });

    it("returns error for password without lowercase", () => {
      expect(validatePassword("PASSWORD1!")).toBe(
        "Password must contain at least one lowercase letter"
      );
    });

    it("returns error for password without number", () => {
      expect(validatePassword("Password!")).toBe(
        "Password must contain at least one number"
      );
    });

    it("returns error for password without special character", () => {
      expect(validatePassword("Password1")).toBe(
        "Password must contain at least one special character (!@#$%^&*...)"
      );
    });
  });

  describe("validateConfirmPassword", () => {
    it("returns undefined when passwords match", () => {
      expect(
        validateConfirmPassword("Password1!", "Password1!")
      ).toBeUndefined();
    });

    it("returns error for empty confirm password", () => {
      expect(validateConfirmPassword("Password1!", "")).toBe(
        "Please confirm your password"
      );
    });

    it("returns error when passwords do not match", () => {
      expect(validateConfirmPassword("Password1!", "DifferentPass1!")).toBe(
        "Passwords do not match"
      );
    });
  });
});
