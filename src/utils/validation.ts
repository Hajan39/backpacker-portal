export const EMAIL_REGEX = /\S+@\S+\.\S+/;

export const validateEmail = (email: string): string | undefined => {
  if (!email) {
    return 'Email is required';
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
  if (password.length < 6) {
    return 'Password must be at least 6 characters';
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
  return;
};
