/**
 * Input sanitization utilities for security
 * Protects against XSS, injection attacks, and malicious input
 */

// Regex patterns for sanitization (defined at top level for performance)
// Note: Control character removal is handled by a dedicated function to avoid regex issues

// Character code constants
const FIRST_PRINTABLE_CHAR = 32;
const DELETE_CHAR = 127;
const LAST_C1_CONTROL_CHAR = 159;
const TAB_CHAR = 9;
const NEWLINE_CHAR = 10;
const CARRIAGE_RETURN_CHAR = 13;
const SCRIPT_TAG_REGEX = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
const JAVASCRIPT_PROTOCOL_REGEX = /javascript:/gi;
const EVENT_HANDLER_REGEX = /on\w+\s*=/gi;
const DATA_PROTOCOL_REGEX = /data:/gi;
const VBSCRIPT_PROTOCOL_REGEX = /vbscript:/gi;
const EXPRESSION_REGEX = /expression\s*\(/gi;
const EVAL_REGEX = /eval\s*\(/gi;
const IFRAME_REGEX = /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi;
const HTML_TAG_REGEX = /<[^>]*>/g;
const URL_REGEX = /https?:\/\/[^\s]+/g;
const WWW_REGEX = /www\.[^\s]+/g;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const FILE_SYSTEM_CHARS_REGEX = /[<>:"/\\|?*]/g;
const OBJECT_TAG_REGEX = /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/i;
const EMBED_TAG_REGEX = /<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/i;

/**
 * Remove control characters (C0, DEL and C1) while keeping every printable
 * character, including accented letters, non-Latin scripts and emoji.
 */
function removeControlCharacters(input: string): string {
  let result = "";
  for (let i = 0; i < input.length; i++) {
    const charCode = input.charCodeAt(i);
    const isSafeWhitespace =
      charCode === TAB_CHAR ||
      charCode === NEWLINE_CHAR ||
      charCode === CARRIAGE_RETURN_CHAR;
    const isControl =
      charCode < FIRST_PRINTABLE_CHAR ||
      (charCode >= DELETE_CHAR && charCode <= LAST_C1_CONTROL_CHAR);
    if (isSafeWhitespace || !isControl) {
      result += input[i];
    }
  }
  return result;
}

/**
 * HTML entities mapping for safe text rendering
 */
const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#x27;",
  "/": "&#x2F;",
  "`": "&#x60;",
  "=": "&#x3D;",
};

/**
 * Escape HTML entities to prevent XSS
 */
export function escapeHtml(text: string): string {
  if (typeof text !== "string") {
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
  if (typeof input !== "string") {
    return "";
  }

  const {
    maxLength = 1000,
    allowHtml = false,
    allowUrls = false,
    allowEmails = false,
  } = options;

  let sanitized = input.trim();

  // Remove null bytes and control characters
  sanitized = removeControlCharacters(sanitized);

  // Remove script tags and dangerous patterns
  sanitized = sanitized.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    ""
  );
  sanitized = sanitized.replace(/javascript:/gi, "");
  sanitized = sanitized.replace(/on\w+\s*=/gi, "");
  sanitized = sanitized.replace(/data:/gi, "");
  sanitized = sanitized.replace(/vbscript:/gi, "");
  sanitized = sanitized.replace(/expression\s*\(/gi, "");
  sanitized = sanitized.replace(/eval\s*\(/gi, "");

  // Remove HTML if not allowed
  if (!allowHtml) {
    sanitized = sanitized.replace(HTML_TAG_REGEX, "");
  }

  // Remove URLs if not allowed
  if (!allowUrls) {
    sanitized = sanitized.replace(URL_REGEX, "");
    sanitized = sanitized.replace(WWW_REGEX, "");
  }

  // Remove emails if not allowed
  if (!allowEmails) {
    sanitized = sanitized.replace(EMAIL_REGEX, "");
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
  if (typeof email !== "string") {
    return "";
  }

  let sanitized = email.trim().toLowerCase();

  // Remove dangerous characters
  sanitized = sanitized.replace(/[<>"'`]/g, "");

  // Remove multiple dots and special patterns
  sanitized = sanitized.replace(/\.{2,}/g, ".");
  sanitized = sanitized.replace(/^\.+|\.+$/g, "");

  return sanitized;
}

/**
 * Sanitize URL input
 */
export function sanitizeUrl(url: string): string {
  if (typeof url !== "string") {
    return "";
  }

  const input = url.trim();
  if (!input || /[\u0000-\u0020\u007f]/.test(input) || input.startsWith("//")) {
    return "";
  }

  // Treat protocol-less input as HTTPS, but never repair a dangerous or
  // malformed explicit scheme into a seemingly safe URL.
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(input);
  const candidate = hasScheme ? input : `https://${input}`;

  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password
    ) {
      return "";
    }

    return parsed.href;
  } catch {
    return "";
  }
}

/**
 * Sanitize numeric input
 */
export function sanitizeNumber(input: string | number): number | null {
  if (typeof input === "number") {
    return Number.isFinite(input) ? input : null;
  }

  if (typeof input !== "string") {
    return null;
  }

  const cleaned = input.replace(/[^\d.-]/g, "");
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
  if (typeof phone !== "string") {
    return "";
  }

  // Keep only digits, spaces, dashes, parentheses, and plus sign
  let sanitized = phone.replace(/[^\d\s\-()+]/g, "");

  // Remove multiple spaces
  sanitized = sanitized.replace(/\s+/g, " ");

  // Remove multiple dashes
  sanitized = sanitized.replace(/-+/g, "-");

  return sanitized.trim();
}

/**
 * Sanitize file name input
 */
export function sanitizeFileName(fileName: string): string {
  if (typeof fileName !== "string") {
    return "";
  }

  let sanitized = fileName.trim();

  // Remove dangerous characters for file systems
  sanitized = sanitized.replace(FILE_SYSTEM_CHARS_REGEX, "");
  // Remove control characters
  sanitized = removeControlCharacters(sanitized);

  // Remove multiple dots (except file extension)
  sanitized = sanitized.replace(/\.{2,}/g, ".");

  // Remove leading/trailing dots
  sanitized = sanitized.replace(/^\.+|\.+$/g, "");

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
    .filter((tag) => typeof tag === "string" && tag.trim().length > 0)
    .map((tag) => sanitizeText(tag.trim(), { maxLength: 50 }))
    .filter((tag) => tag.length > 0);
}

/**
 * Sanitize object with string values
 */
export function sanitizeObject<T extends Record<string, unknown>>(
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
    if (typeof value === "string") {
      (sanitized as Record<string, unknown>)[key] = sanitizeText(
        value,
        options
      );
    } else if (
      Array.isArray(value) &&
      value.length > 0 &&
      typeof value[0] === "string"
    ) {
      (sanitized as Record<string, unknown>)[key] = sanitizeTags(value);
    }
  }

  return sanitized;
}

/**
 * Validate if input contains potentially dangerous content
 */
export function containsDangerousContent(input: string): boolean {
  if (typeof input !== "string") {
    return false;
  }

  const dangerousPatterns = [
    SCRIPT_TAG_REGEX,
    JAVASCRIPT_PROTOCOL_REGEX,
    EVENT_HANDLER_REGEX,
    DATA_PROTOCOL_REGEX,
    VBSCRIPT_PROTOCOL_REGEX,
    EXPRESSION_REGEX,
    EVAL_REGEX,
    IFRAME_REGEX,
    OBJECT_TAG_REGEX,
    EMBED_TAG_REGEX,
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
    dangerousPatterns.push("dangerous_content_detected");
  }

  return {
    originalLength: original.length,
    sanitizedLength: sanitized.length,
    removedChars: original.length - sanitized.length,
    dangerousPatterns,
  };
}
