/**
 * Human-friendly, never-inflated count. Small numbers are shown exactly;
 * larger ones are rounded DOWN to a clean threshold with a "+".
 */
export function formatCount(n: number): string {
  if (n < 10) {
    return String(n);
  }
  if (n < 100) {
    return `${Math.floor(n / 10) * 10}+`;
  }
  if (n < 1000) {
    return `${Math.floor(n / 50) * 50}+`;
  }
  if (n < 10_000) {
    const k = Math.floor(n / 100) / 10;
    return `${k}k+`;
  }
  return `${Math.floor(n / 1000)}k+`;
}
