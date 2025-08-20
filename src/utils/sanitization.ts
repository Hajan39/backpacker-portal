/**
 * Input sanitization utilities for security
 * Protects against XSS, injection attacks, and malicious input
 */

/**
 * HTML entities mapping for safe text rendering
 */
const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
  '`': '&#x60;',
  '=': '&#x3D;',
};

/**
 * Escape HTML entities to prevent XSS
 */
export function escapeHtml(text: string): string {
  if (typeof text !== 'string') {
    return String(text);
  }

  return text.replace(/[&<>"'`=/]/g, (char) => HTML_ENTITIES[char] || char);
}

/**
 * Sanitize text input by removing dangerous characters and patterns
 */
export function sanitizeText(
  input: string,
  options: {
    maxLength?: number;
    allowHtml?: boolean;
    allowUrls?: boolean;
    allowEmails?: boolean;
  } = {}
): string {
  if (typeof input !== 'string') {
    return '';
  }

  const {
    maxLength = 1000,
    allowHtml = false,
    allowUrls = false,
    allowEmails = false,
  } = options;

  let sanitized = input.trim();

  // Remove null bytes and control characters
  sanitized = sanitized.replace(/[\u0000-\u001F\u007F]/g, '');

  // Remove script tags and dangerous patterns
  sanitized = sanitized.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    ''
  );
  sanitized = sanitized.replace(/javascript:/gi, '');
  sanitized = sanitized.replace(/on\w+\s*=/gi, '');
  sanitized = sanitized.replace(/data:/gi, '');
  sanitized = sanitized.replace(/vbscript:/gi, '');
  sanitized = sanitized.replace(/expression\s*\(/gi, '');
  sanitized = sanitized.replace(/eval\s*\(/gi, '');

  // Remove HTML if not allowed
  if (!allowHtml) {
    sanitized = sanitized.replace(/<[^>]*>/g, '');
  }

  // Remove URLs if not allowed
  if (!allowUrls) {
    sanitized = sanitized.replace(/https?:\/\/[^\s]+/g, '');
    sanitized = sanitized.replace(/www\.[^\s]+/g, '');
  }

  // Remove emails if not allowed
  if (!allowEmails) {
    sanitized = sanitized.replace(
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
      ''
    );
  }

  // Limit length
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }

  return sanitized;
}

/**
 * Sanitize email input
 */
export function sanitizeEmail(email: string): string {
  if (typeof email !== 'string') {
    return '';
  }

  let sanitized = email.trim().toLowerCase();

  // Remove dangerous characters
  sanitized = sanitized.replace(/[<>"'`]/g, '');

  // Remove multiple dots and special patterns
  sanitized = sanitized.replace(/\.{2,}/g, '.');
  sanitized = sanitized.replace(/^\.+|\.+$/g, '');

  return sanitized;
}

/**
 * Sanitize URL input
 */
export function sanitizeUrl(url: string): string {
  if (typeof url !== 'string') {
    return '';
  }

  let sanitized = url.trim();

  // Ensure protocol
  if (!sanitized.match(/^https?:\/\//)) {
    sanitized = `https://${sanitized}`;
  }

  // Remove dangerous protocols
  sanitized = sanitized.replace(/^(javascript|data|vbscript):/gi, '');

  // Remove script tags
  sanitized = sanitized.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    ''
  );

  return sanitized;
}

/**
 * Sanitize numeric input
 */
export function sanitizeNumber(input: string | number): number | null {
  if (typeof input === 'number') {
    return Number.isFinite(input) ? input : null;
  }

  if (typeof input !== 'string') {
    return null;
  }

  const cleaned = input.replace(/[^\d.-]/g, '');
  const parsed = Number.parseFloat(cleaned);

  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Sanitize integer input
 */
export function sanitizeInteger(input: string | number): number | null {
  const num = sanitizeNumber(input);
  if (num === null) {
    return null;
  }

  const integer = Math.floor(num);
  return Number.isFinite(integer) ? integer : null;
}

/**
 * Sanitize phone number input
 */
export function sanitizePhone(phone: string): string {
  if (typeof phone !== 'string') {
    return '';
  }

  // Keep only digits, spaces, dashes, parentheses, and plus sign
  let sanitized = phone.replace(/[^\d\s\-()+]/g, '');

  // Remove multiple spaces
  sanitized = sanitized.replace(/\s+/g, ' ');

  // Remove multiple dashes
  sanitized = sanitized.replace(/-+/g, '-');

  return sanitized.trim();
}

/**
 * Sanitize file name input
 */
export function sanitizeFileName(fileName: string): string {
  if (typeof fileName !== 'string') {
    return '';
  }

  let sanitized = fileName.trim();

  // Remove dangerous characters for file systems
  sanitized = sanitized.replace(/[<>:"/\\|?*\u0000-\u001F]/g, '');

  // Remove multiple dots (except file extension)
  sanitized = sanitized.replace(/\.{2,}/g, '.');

  // Remove leading/trailing dots
  sanitized = sanitized.replace(/^\.+|\.+$/g, '');

  return sanitized;
}

/**
 * Sanitize tags array
 */
export function sanitizeTags(tags: string[]): string[] {
  if (!Array.isArray(tags)) {
    return [];
  }

  return tags
    .filter((tag) => typeof tag === 'string' && tag.trim().length > 0)
    .map((tag) => sanitizeText(tag.trim(), { maxLength: 50 }))
    .filter((tag) => tag.length > 0);
}

/**
 * Sanitize object with string values
 */
export function sanitizeObject<T extends Record<string, any>>(
  obj: T,
  options: {
    maxLength?: number;
    allowHtml?: boolean;
    allowUrls?: boolean;
    allowEmails?: boolean;
  } = {}
): T {
  const sanitized = { ...obj } as T;

  for (const [key, value] of Object.entries(sanitized)) {
    if (typeof value === 'string') {
      (sanitized as any)[key] = sanitizeText(value, options);
    } else if (
      Array.isArray(value) &&
      value.length > 0 &&
      typeof value[0] === 'string'
    ) {
      (sanitized as any)[key] = sanitizeTags(value);
    }
  }

  return sanitized;
}

/**
 * Validate if input contains potentially dangerous content
 */
export function containsDangerousContent(input: string): boolean {
  if (typeof input !== 'string') {
    return false;
  }

  const dangerousPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /data:/i,
    /vbscript:/i,
    /expression\s*\(/i,
    /eval\s*\(/i,
    /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/i,
    /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/i,
    /<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/i,
  ];

  return dangerousPatterns.some((pattern) => pattern.test(input));
}

/**
 * Get sanitization statistics for debugging
 */
export function getSanitizationStats(input: string): {
  originalLength: number;
  sanitizedLength: number;
  removedChars: number;
  dangerousPatterns: string[];
} {
  const original = input;
  const sanitized = sanitizeText(input);

  const dangerousPatterns: string[] = [];
  if (containsDangerousContent(original)) {
    dangerousPatterns.push('dangerous_content_detected');
  }

  return {
    originalLength: original.length,
    sanitizedLength: sanitized.length,
    removedChars: original.length - sanitized.length,
    dangerousPatterns,
  };
}
