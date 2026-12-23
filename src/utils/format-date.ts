import i18next from "i18next";

/** A date the way the reader's language writes it; empty when there is none. */
export function formatDate(value: string | number | Date | null | undefined) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(i18next.resolvedLanguage);
}
