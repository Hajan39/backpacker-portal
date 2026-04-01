import { describe, expect, it } from "vitest";
import {
  formValidators,
  validateField,
  validateForm,
  validationRules,
} from "../form-validation";

describe("validationRules", () => {
  describe("required", () => {
    it("returns error for empty string", () => {
      expect(validationRules.required("", "Name")).toBeTruthy();
    });

    it("returns undefined for valid value", () => {
      expect(validationRules.required("John", "Name")).toBeUndefined();
    });
  });

  describe("email", () => {
    it("returns error for empty email", () => {
      expect(validationRules.email("")).toBe("Email is required");
    });

    it("returns error for invalid email", () => {
      expect(validationRules.email("notanemail")).toBeTruthy();
    });

    it("returns undefined for valid email", () => {
      expect(validationRules.email("test@example.com")).toBeUndefined();
    });
  });

  describe("minLength", () => {
    it("returns error when value is empty", () => {
      expect(validationRules.minLength("", 3, "Name")).toContain("required");
    });

    it("returns error when value is too short", () => {
      const result = validationRules.minLength("ab", 3, "Name");
      expect(result).toContain("at least 3");
    });

    it("returns undefined when value meets minimum", () => {
      expect(validationRules.minLength("abc", 3, "Name")).toBeUndefined();
    });

    it("returns error for whitespace-only input", () => {
      expect(validationRules.minLength("   ", 3, "Name")).toContain("required");
    });
  });

  describe("maxLength", () => {
    it("returns error when value exceeds maximum", () => {
      const result = validationRules.maxLength("abcde", 4, "Name");
      expect(result).toContain("less than 4");
    });

    it("returns undefined when value is within limit", () => {
      expect(validationRules.maxLength("abc", 5, "Name")).toBeUndefined();
    });

    it("returns undefined for empty value", () => {
      expect(validationRules.maxLength("", 5, "Name")).toBeUndefined();
    });
  });

  describe("url", () => {
    it("returns undefined for empty value (optional)", () => {
      expect(validationRules.url("")).toBeUndefined();
    });

    it("returns undefined for valid URL", () => {
      expect(validationRules.url("https://example.com")).toBeUndefined();
    });

    it("returns error for invalid URL", () => {
      expect(validationRules.url("not-a-url")).toContain("valid URL");
    });
  });

  describe("phone", () => {
    it("returns undefined for empty value (optional)", () => {
      expect(validationRules.phone("")).toBeUndefined();
    });

    it("returns undefined for valid phone", () => {
      expect(validationRules.phone("+420123456789")).toBeUndefined();
    });

    it("returns error for invalid phone", () => {
      expect(validationRules.phone("abc")).toContain("valid phone");
    });

    it("handles phone with spaces and dashes", () => {
      expect(validationRules.phone("+1 (234) 567-8901")).toBeUndefined();
    });
  });

  describe("numeric", () => {
    it("returns error for empty value", () => {
      expect(validationRules.numeric("", "Age")).toContain("required");
    });

    it("returns error for non-numeric value", () => {
      expect(validationRules.numeric("abc", "Age")).toContain("must be a number");
    });

    it("returns undefined for numeric value", () => {
      expect(validationRules.numeric("42", "Age")).toBeUndefined();
    });

    it("returns undefined for negative number", () => {
      expect(validationRules.numeric("-5", "Amount")).toBeUndefined();
    });
  });

  describe("positiveNumber", () => {
    it("returns error for zero", () => {
      expect(validationRules.positiveNumber("0", "Price")).toContain("greater than 0");
    });

    it("returns error for negative number", () => {
      expect(validationRules.positiveNumber("-1", "Price")).toContain("greater than 0");
    });

    it("returns undefined for positive number", () => {
      expect(validationRules.positiveNumber("10", "Price")).toBeUndefined();
    });

    it("returns error for non-numeric value", () => {
      expect(validationRules.positiveNumber("abc", "Price")).toContain("must be a number");
    });
  });

  describe("range", () => {
    it("returns error for value below min", () => {
      expect(validationRules.range("0", 1, 10, "Rating")).toContain("between 1 and 10");
    });

    it("returns error for value above max", () => {
      expect(validationRules.range("11", 1, 10, "Rating")).toContain("between 1 and 10");
    });

    it("returns undefined for value within range", () => {
      expect(validationRules.range("5", 1, 10, "Rating")).toBeUndefined();
    });

    it("accepts boundary values", () => {
      expect(validationRules.range("1", 1, 10, "Rating")).toBeUndefined();
      expect(validationRules.range("10", 1, 10, "Rating")).toBeUndefined();
    });
  });
});

describe("formValidators", () => {
  describe("contactForm", () => {
    it("returns valid for correct data", () => {
      const result = formValidators.contactForm({
        name: "John Doe",
        email: "john@example.com",
        subject: "Hello World",
        message: "This is a test message for contact.",
      });
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("returns errors for empty fields", () => {
      const result = formValidators.contactForm({
        name: "",
        email: "",
        subject: "",
        message: "",
      });
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it("validates email format", () => {
      const result = formValidators.contactForm({
        name: "John Doe",
        email: "invalid-email",
        subject: "Hello World",
        message: "This is a test message for contact.",
      });
      expect(result.isValid).toBe(false);
    });
  });

  describe("registrationForm", () => {
    it("returns valid for correct data", () => {
      const result = formValidators.registrationForm({
        firstName: "John",
        lastName: "Doe",
        email: "john@example.com",
        password: "StrongP@ss1",
        confirmPassword: "StrongP@ss1",
      });
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("returns error for short first name", () => {
      const result = formValidators.registrationForm({
        firstName: "J",
        lastName: "Doe",
        email: "john@example.com",
        password: "StrongP@ss1",
        confirmPassword: "StrongP@ss1",
      });
      expect(result.isValid).toBe(false);
    });

    it("returns error for password mismatch", () => {
      const result = formValidators.registrationForm({
        firstName: "John",
        lastName: "Doe",
        email: "john@example.com",
        password: "StrongP@ss1",
        confirmPassword: "DifferentPassword1!",
      });
      expect(result.isValid).toBe(false);
    });
  });

  describe("profileForm", () => {
    it("returns valid for correct data", () => {
      const result = formValidators.profileForm({
        firstName: "John",
        lastName: "Doe",
        email: "john@example.com",
      });
      expect(result.isValid).toBe(true);
    });

    it("validates bio length", () => {
      const result = formValidators.profileForm({
        firstName: "John",
        lastName: "Doe",
        email: "john@example.com",
        bio: "x".repeat(501),
      });
      expect(result.isValid).toBe(false);
    });

    it("allows empty bio", () => {
      const result = formValidators.profileForm({
        firstName: "John",
        lastName: "Doe",
        email: "john@example.com",
        bio: undefined,
      });
      expect(result.isValid).toBe(true);
    });
  });
});

describe("validateForm", () => {
  it("returns valid when all rules pass", () => {
    const result = validateForm(
      { name: "John", age: "25" },
      {
        name: (v) => (v ? undefined : "Required"),
        age: (v) => (v ? undefined : "Required"),
      }
    );
    expect(result.isValid).toBe(true);
    expect(Object.keys(result.errors)).toHaveLength(0);
  });

  it("returns errors for failing rules", () => {
    const result = validateForm(
      { name: "", age: "25" },
      {
        name: (v) => (v ? undefined : "Name is required"),
      }
    );
    expect(result.isValid).toBe(false);
    expect(result.errors.name).toBe("Name is required");
  });

  it("skips fields without rules", () => {
    const result = validateForm({ name: "John", age: "" }, {});
    expect(result.isValid).toBe(true);
  });
});

describe("validateField", () => {
  it("returns first error from rule chain", () => {
    const result = validateField("", [
      (v) => (v ? undefined : "Required"),
      (v) => (v.length >= 3 ? undefined : "Too short"),
    ]);
    expect(result).toBe("Required");
  });

  it("returns undefined when all rules pass", () => {
    const result = validateField("John", [
      (v) => (v ? undefined : "Required"),
      (v) => (v.length >= 3 ? undefined : "Too short"),
    ]);
    expect(result).toBeUndefined();
  });

  it("returns undefined for empty rules array", () => {
    expect(validateField("anything", [])).toBeUndefined();
  });
});
