export const EMAIL_REGEX = /\S+@\S+\.\S+/;
export const UPPERCASE_REGEX = /[A-Z]/;
export const LOWERCASE_REGEX = /[a-z]/;
export const NUMBER_REGEX = /\d/;
export const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;

// Import sanitization utilities
import { sanitizeEmail, sanitizeTags, sanitizeText } from './sanitization';

export const validateEmail = (email: string): string | undefined => {
  if (!email) {
    return 'Email is required';
  }

  // Sanitize email input
  const sanitizedEmail = sanitizeEmail(email);
  if (sanitizedEmail !== email) {
    return 'Email contains invalid characters';
  }

  if (!EMAIL_REGEX.test(email)) {
    return 'Email is invalid';
  }
  return;
};

export const validatePassword = (password: string): string | undefined => {
  if (!password) {
    return 'Password is required';
  }

  // Sanitize password input
  const sanitizedPassword = sanitizeText(password, { maxLength: 128 });
  if (sanitizedPassword !== password) {
    return 'Password contains invalid characters';
  }

  if (password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (password.length > 128) {
    return 'Password must be less than 128 characters';
  }

  // Check for at least one uppercase letter
  if (!UPPERCASE_REGEX.test(password)) {
    return 'Password must contain at least one uppercase letter';
  }

  // Check for at least one lowercase letter
  if (!LOWERCASE_REGEX.test(password)) {
    return 'Password must contain at least one lowercase letter';
  }

  // Check for at least one number
  if (!NUMBER_REGEX.test(password)) {
    return 'Password must contain at least one number';
  }

  // Check for at least one special character
  if (!SPECIAL_CHAR_REGEX.test(password)) {
    return 'Password must contain at least one special character (!@#$%^&*...)';
  }

  return;
};

export const validateConfirmPassword = (
  password: string,
  confirmPassword: string
): string | undefined => {
  if (!confirmPassword) {
    return 'Please confirm your password';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match';
  }
  return;
};

export const validateRequired = (
  value: string,
  fieldName: string
): string | undefined => {
  if (!value?.trim()) {
    return `${fieldName} is required`;
  }

  // Sanitize required input
  const sanitizedValue = sanitizeText(value, { maxLength: 500 });
  if (sanitizedValue !== value) {
    return `${fieldName} contains invalid characters`;
  }

  return;
};

/**
 * Validate and sanitize tags array
 */
export const validateTags = (tags: string[]): string | undefined => {
  if (!Array.isArray(tags)) {
    return 'Tags must be an array';
  }

  const sanitizedTags = sanitizeTags(tags);
  if (sanitizedTags.length !== tags.length) {
    return 'Some tags contain invalid characters';
  }

  return;
};
