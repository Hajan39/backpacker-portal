import type { TFunction } from "i18next";
import {
  type FormStep,
  type Problems,
  refusedField,
} from "@/components/forms/steps/form-step";
import type { LocationData } from "@/components/forms/user/location-select";

const MIN_VEHICLE_YEAR = 1900;
const SALE = /\bsale\b/;

export type ListingValues = {
  title: string;
  description: string;
  category: string;
  condition: string | null;
  photos: string[];
  /** How many new photos were chosen. A draft keeps the number, not the files. */
  newPhotos: number;
  forSale: boolean;
  sellerBusiness: boolean;
  price: number;
  currency: string;
  vehicleDetails: {
    make: string;
    model: string;
    year: number;
    mileage_km: number;
    vin: string;
    inspection_valid_until: string;
    inspection_notes: string;
    equipment: string[];
  };
  /** Equipment that was typed, but not added yet. */
  typedEquipment: string;
  locations: LocationData[];
};

export type ListingField =
  | Exclude<keyof ListingValues, "vehicleDetails">
  | `vehicleDetails.${keyof ListingValues["vehicleDetails"]}`;

export const NO_PLACE: LocationData = {
  countryIso2: "",
  cityName: "",
  countryName: "",
  latitude: null,
  longitude: null,
};

export const emptyListing = (): ListingValues => ({
  title: "",
  description: "",
  // Chosen by the member: a car needs steps that nothing else has.
  category: "",
  condition: "good",
  photos: [],
  newPhotos: 0,
  // Somebody who writes an advert wants it to be seen.
  forSale: true,
  sellerBusiness: false,
  price: 0,
  currency: "CZK",
  vehicleDetails: {
    make: "",
    model: "",
    year: new Date().getFullYear(),
    mileage_km: 0,
    vin: "",
    inspection_valid_until: "",
    inspection_notes: "",
    equipment: [],
  },
  typedEquipment: "",
  locations: [NO_PLACE],
});

/** The category comes first, because the later steps depend on it. */
export function listingSteps(
  t: TFunction,
  isVehicle: boolean,
  editing: boolean
): FormStep<ListingField>[] {
  const photos: FormStep<ListingField> = {
    name: "photos",
    title: t("listings.form.photosAndCategory"),
    fields: ["photos", "newPhotos", "category"],
  };
  const price: FormStep<ListingField> = {
    name: "price",
    title: t("listings.form.priceAndPlace"),
    fields: ["forSale", "price", "currency", "sellerBusiness", "locations"],
  };
  const thing: FormStep<ListingField>[] = isVehicle
    ? [
        {
          name: "vehicle",
          title: t("listings.form.vehicleDetails", "Vehicle Details"),
          fields: [
            "title",
            "vehicleDetails.make",
            "vehicleDetails.model",
            "vehicleDetails.year",
            "vehicleDetails.mileage_km",
            "condition",
          ],
        },
        {
          name: "equipment",
          title: t("listings.form.equipmentAndDescription"),
          fields: [
            "vehicleDetails.equipment",
            "typedEquipment",
            "description",
            "vehicleDetails.inspection_valid_until",
            "vehicleDetails.inspection_notes",
            "vehicleDetails.vin",
          ],
        },
      ]
    : [
        {
          name: "thing",
          title: t("listings.form.basicInfo", "Basic Information"),
          fields: ["title", "condition", "description"],
        },
      ];
  return [
    photos,
    ...thing,
    price,
    ...(editing
      ? []
      : [{ name: "check", title: t("steps.check"), fields: [] }]),
  ];
}

export function listingProblems(
  t: TFunction,
  value: ListingValues
): Problems<ListingField> {
  const problems: Problems<ListingField> = {};
  if (!value.category) {
    problems.category = t("jobs.create.categoryRequired");
  }
  if (!value.title) {
    problems.title = t("steps.required");
  }
  if (!value.description) {
    problems.description = t("steps.required");
  }
  if (value.forSale && !(value.price > 0)) {
    problems.price = t(
      "listings.form.priceRequired",
      "Enter a price greater than 0 to list the item for sale."
    );
  }
  if (value.category === "vehicle") {
    const { make, model, year, mileage_km } = value.vehicleDetails;
    if (!make) {
      problems["vehicleDetails.make"] = t("steps.required");
    }
    if (!model) {
      problems["vehicleDetails.model"] = t("steps.required");
    }
    const maxYear = new Date().getFullYear() + 1;
    if (
      !(Number.isInteger(year) && year >= MIN_VEHICLE_YEAR && year <= maxYear)
    ) {
      problems["vehicleDetails.year"] = t(
        "listings.form.invalidYear",
        "Enter a year between {{min}} and {{max}}.",
        { min: MIN_VEHICLE_YEAR, max: maxYear }
      );
    }
    if (!(Number.isInteger(mileage_km) && mileage_km >= 0)) {
      problems["vehicleDetails.mileage_km"] = t("steps.wholeNumber");
    }
  }
  return problems;
}

export class PhotosNotUploaded extends Error {}

const COLUMNS = ["title", "description", "category", "condition"] as const;

/** The field to go back to after the listing was refused. */
export function refusedListingField(
  error: unknown,
  isVehicle: boolean
): ListingField | undefined {
  if (error instanceof PhotosNotUploaded) {
    return "photos";
  }
  const message = error instanceof Error ? error.message : "";
  if (message.includes("rental_vehicle")) {
    return "category";
  }
  if (message.includes("too_long")) {
    return "description";
  }
  // The services say which part of the listing they were saving.
  if (isVehicle && message.includes("vehicle details")) {
    return "vehicleDetails.make";
  }
  if (SALE.test(message)) {
    return "price";
  }
  if (message.includes("location")) {
    return "locations";
  }
  return refusedField(error, COLUMNS);
}
