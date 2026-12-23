import type { TFunction } from "i18next";

/** Translated labels for the raw listing values stored in the database. */

export function getListingCategoryLabel(t: TFunction, category: string) {
  const labels: Record<string, string> = {
    vehicle: t("listings.categories.vehicle", "Vehicle"),
    camping_gear: t("listings.categories.campingGear", "Camping Gear"),
    electronics: t("listings.categories.electronics", "Electronics"),
    clothing: t("listings.categories.clothing", "Clothing"),
    tools: t("listings.categories.tools", "Tools"),
    sports: t("listings.categories.sports", "Sports"),
    books: t("listings.categories.books", "Books"),
    other: t("listings.categories.other", "Other"),
  };
  return labels[category] ?? category.replace(/_/g, " ");
}

export function getListingConditionLabel(t: TFunction, condition: string) {
  const labels: Record<string, string> = {
    new: t("listings.conditions.new", "New"),
    excellent: t("listings.conditions.excellent", "Excellent"),
    good: t("listings.conditions.good", "Good"),
    fair: t("listings.conditions.fair", "Fair"),
    poor: t("listings.conditions.poor", "Poor"),
  };
  return labels[condition] ?? condition;
}

export function getListingStatusLabel(t: TFunction, status: string) {
  const labels: Record<string, string> = {
    owned: t("listings.card.inInventory", "In Inventory"),
    for_sale: t("listings.stats.forSale", "For Sale"),
    pending_transfer: t("listings.card.pendingTransfer", "Pending Transfer"),
    sold: t("listings.card.sold", "Sold"),
    deleted: t("listings.status.deleted", "Deleted"),
  };
  return labels[status] ?? status.replace(/_/g, " ");
}
