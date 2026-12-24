import type { TFunction } from "i18next";

/**
 * Why the database would not sell, delete or change a thing that is lent.
 * Null when the error is about something else.
 */
export function rentalRefusal(t: TFunction, error: unknown): string | null {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("rental_open")) {
    return t(
      "listings.rental.open",
      "This thing is lent or promised to somebody. Finish or cancel that loan first."
    );
  }
  if (message.includes("rental_vehicle")) {
    return t(
      "listings.rental.vehicle",
      "This thing is offered for rent, and vehicles cannot be. Switch lending off first."
    );
  }
  return null;
}
