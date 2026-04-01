import {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
  validateRequired,
} from "./validation";

const PHONE_REGEX = /^[+]?[1-9][\d]{0,15}$/;

/**
 * Common validation rules for forms
 */
export const validationRules = {
  required: (value: string, fieldName: string) =>
    validateRequired(value, fieldName),

  email: (value: string) => {
    if (!value) {
      return "Email is required";
    }
    return validateEmail(value);
  },

  minLength: (value: string, minLength: number, fieldName: string) => {
    if (!value?.trim()) {
      return `${fieldName} is required`;
    }
    if (value.trim().length < minLength) {
      return `${fieldName} must be at least ${minLength} characters long`;
    }
    return;
  },

  maxLength: (value: string, maxLength: number, fieldName: string) => {
    if (value && value.length > maxLength) {
      return `${fieldName} must be less than ${maxLength} characters`;
    }
    return;
  },

  url: (value: string) => {
    if (!value) {
      return; // Optional URL
    }
    try {
      new URL(value);
      return;
    } catch {
      return "Please enter a valid URL";
    }
  },

  phone: (value: string) => {
    if (!value) {
      return; // Optional phone
    }
    if (!PHONE_REGEX.test(value.replace(/[\s\-()]/g, ""))) {
      return "Please enter a valid phone number";
    }
    return;
  },

  numeric: (value: string, fieldName: string) => {
    if (!value) {
      return `${fieldName} is required`;
    }
    if (Number.isNaN(Number(value))) {
      return `${fieldName} must be a number`;
    }
    return;
  },

  positiveNumber: (value: string, fieldName: string) => {
    const numericError = validationRules.numeric(value, fieldName);
    if (numericError) {
      return numericError;
    }

    if (Number(value) <= 0) {
      return `${fieldName} must be greater than 0`;
    }
    return;
  },

  range: (value: string, min: number, max: number, fieldName: string) => {
    const numericError = validationRules.numeric(value, fieldName);
    if (numericError) {
      return numericError;
    }

    const num = Number(value);
    if (num < min || num > max) {
      return `${fieldName} must be between ${min} and ${max}`;
    }
    return;
  },
};

/**
 * Validation schemas for common forms
 */
export const formValidators = {
  contactForm: (data: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => {
    const errors: string[] = [];

    const nameError = validationRules.minLength(data.name, 2, "Name");
    if (nameError) {
      errors.push(nameError);
    }

    const emailError = validationRules.email(data.email);
    if (emailError) {
      errors.push(emailError);
    }

    const subjectError = validationRules.minLength(data.subject, 5, "Subject");
    if (subjectError) {
      errors.push(subjectError);
    }

    const messageError = validationRules.minLength(data.message, 10, "Message");
    if (messageError) {
      errors.push(messageError);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },

  registrationForm: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => {
    const errors: string[] = [];

    const firstNameError = validationRules.minLength(
      data.firstName,
      2,
      "First name"
    );
    if (firstNameError) {
      errors.push(firstNameError);
    }

    const lastNameError = validationRules.minLength(
      data.lastName,
      2,
      "Last name"
    );
    if (lastNameError) {
      errors.push(lastNameError);
    }

    const emailError = validationRules.email(data.email);
    if (emailError) {
      errors.push(emailError);
    }

    // Password validation - using existing password validator
    const passwordError = validatePassword(data.password);
    if (passwordError) {
      errors.push(passwordError);
    }

    const confirmPasswordError = validateConfirmPassword(
      data.password,
      data.confirmPassword
    );
    if (confirmPasswordError) {
      errors.push(confirmPasswordError);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },

  profileForm: (data: {
    firstName: string;
    lastName: string;
    email: string;
    bio?: string;
  }) => {
    const errors: string[] = [];

    const firstNameError = validationRules.minLength(
      data.firstName,
      2,
      "First name"
    );
    if (firstNameError) {
      errors.push(firstNameError);
    }

    const lastNameError = validationRules.minLength(
      data.lastName,
      2,
      "Last name"
    );
    if (lastNameError) {
      errors.push(lastNameError);
    }

    const emailError = validationRules.email(data.email);
    if (emailError) {
      errors.push(emailError);
    }

    if (data.bio) {
      const bioError = validationRules.maxLength(data.bio, 500, "Bio");
      if (bioError) {
        errors.push(bioError);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },
};

/**
 * Generic form validation utility
 */
// biome-ignore lint/suspicious/noExplicitAny: generic form validation requires any for dynamic field types
export function validateForm<T extends Record<string, any>>(
  data: T,
  // biome-ignore lint/suspicious/noExplicitAny: validation rules accept any field value
  rules: Partial<Record<keyof T, (value: any) => string | undefined>>
): { isValid: boolean; errors: Partial<Record<keyof T, string>> } {
  const errors: Partial<Record<keyof T, string>> = {};

  for (const [field, rule] of Object.entries(rules)) {
    if (rule) {
      const error = rule(data[field as keyof T]);
      if (error) {
        errors[field as keyof T] = error;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Field-level validation helper
 */
export function validateField(
  // biome-ignore lint/suspicious/noExplicitAny: generic field validation
  value: any,
  // biome-ignore lint/suspicious/noExplicitAny: generic validation rules
  rules: Array<(value: any) => string | undefined>
): string | undefined {
  for (const rule of rules) {
    const error = rule(value);
    if (error) {
      return error;
    }
  }
  return;
}

// biome-ignore lint/performance/noBarrelFile: intentional re-exports for convenience
export {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
  validateRequired,
} from "./validation";
