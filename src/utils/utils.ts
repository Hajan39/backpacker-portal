/**
 * Generates a unique ID that works in all browsers
 * Falls back to Math.random() if generateId() is not available
 */
export function generateId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }

  // Simple fallback for older browsers
  return `id-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
