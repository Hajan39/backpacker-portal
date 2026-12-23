/**
 * "  Taupō " and "taupo" are the same town. The same rule as the database
 * function town_key(), which decides what matches.
 */
export function townKey(town: string): string {
  return town
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .replaceAll("ł", "l")
    .replaceAll("ø", "o")
    .replaceAll("đ", "d");
}
