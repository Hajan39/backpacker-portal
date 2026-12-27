import { useStore } from "@tanstack/react-form";
import {
  Car,
  ChevronDown,
  DollarSign,
  MapPin,
  Package,
  Plus,
  X,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorMessage } from "@/components/common/error-message";
import { CurrencySelect } from "@/components/forms/currency-select";
import { useAppForm } from "@/components/forms/form-context";
import {
  type LocationData,
  LocationSelect,
} from "@/components/forms/user/location-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/auth/auth-context";
import { useDraft, useKeepDraft } from "@/hooks/use-draft";
import { uploadPhotos } from "@/services/photos-service";
import type { CreateListingData, ListingWithDetails } from "@/types/listings";
import { LISTING_CATEGORIES, LISTING_CONDITION } from "@/types/listings";
import type { CurrencyCode } from "@/utils/currency";
import {
  getListingCategoryLabel,
  getListingConditionLabel,
} from "@/utils/listing-labels";
import { rentalRefusal } from "@/utils/rental-refusal";

class PhotosNotUploaded extends Error {}

const MIN_VEHICLE_YEAR = 1900;

/** Where most travellers sell. Elsewhere the currency stays as it is. */
const CURRENCY_OF: Record<string, string> = {
  AU: "AUD",
  CA: "CAD",
  CZ: "CZK",
  GB: "GBP",
  JP: "JPY",
  NZ: "NZD",
  PL: "PLN",
  US: "USD",
  ...Object.fromEntries(
    [
      "AT",
      "BE",
      "DE",
      "ES",
      "FI",
      "FR",
      "GR",
      "IE",
      "IT",
      "NL",
      "PT",
      "SK",
    ].map((country) => [country, "EUR"])
  ),
};

const ImageGalleryUpload = lazy(() =>
  import("@/components/forms/image-gallery-upload").then((m) => ({
    default: m.ImageGalleryUpload,
  }))
);

const LocationsMap = lazy(() =>
  import("@/components/maps/locations-map").then((m) => ({
    default: m.LocationsMap,
  }))
);

// Location item component using LocationSelect
const LocationItem: React.FC<{
  location: LocationData;
  index: number;
  onUpdate: (location: LocationData) => void;
  onRemove: () => void;
  canRemove: boolean;
}> = ({ location, index, onUpdate, onRemove, canRemove }) => {
  const { t } = useTranslation();

  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <LocationSelect
          className="w-full"
          label={
            index === 0
              ? t("listings.form.primaryLocation", "Primary Location")
              : t("listings.form.locationN", "Location {{n}}", { n: index + 1 })
          }
          onChange={(value) => {
            if (typeof value === "object" && "countryIso2" in value) {
              onUpdate(value);
            }
          }}
          placeholder={t(
            "listings.form.searchLocation",
            "Search country or city..."
          )}
          returnStructured={true}
          value={location}
        />
      </div>
      {canRemove && (
        <Button
          aria-label={t("common.remove", "Remove")}
          className="mt-5 h-11 w-11 shrink-0 p-0 text-danger hover:text-danger"
          onClick={onRemove}
          size="sm"
          type="button"
          variant="ghost"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
};

type FormData = {
  title: string;
  description: string;
  category: string;
  condition: string | null;
  photos: string[];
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
  locations: Array<{
    countryIso2: string;
    cityName: string;
    countryName: string;
    latitude: number | null;
    longitude: number | null;
  }>;
};

type ListingFormProps = {
  initialValues?: Partial<FormData>;
  onSubmit: (data: CreateListingData) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  /** Keep what is written under this name until it is saved. */
  draftName?: string;
};

// Helper function to convert ListingWithDetails to FormData
export function listingToFormData(
  listing: ListingWithDetails
): Partial<FormData> {
  const primaryLocation = listing.primary_location || listing.locations?.[0];

  return {
    title: listing.title,
    description: listing.description,
    category: listing.category,
    condition: listing.condition || null,
    photos: listing.photos || [],
    forSale: listing.status === "for_sale",
    sellerBusiness: listing.seller_business ?? false,
    price: listing.sale?.price || 0,
    currency: listing.sale?.currency || "CZK",
    vehicleDetails: listing.vehicle_details
      ? {
          make: listing.vehicle_details.make,
          model: listing.vehicle_details.model,
          year: listing.vehicle_details.year,
          mileage_km: listing.vehicle_details.mileage_km || 0,
          vin: listing.vehicle_details.vin || "",
          inspection_valid_until:
            listing.vehicle_details.inspection_valid_until || "",
          inspection_notes: listing.vehicle_details.inspection_notes || "",
          equipment: listing.vehicle_details.equipment || [],
        }
      : {
          make: "",
          model: "",
          year: new Date().getFullYear(),
          mileage_km: 0,
          vin: "",
          inspection_valid_until: "",
          inspection_notes: "",
          equipment: [],
        },
    locations: (() => {
      if (listing.locations && listing.locations.length > 0) {
        return listing.locations.map((loc) => ({
          countryIso2: "", // Will be populated from country name
          cityName: loc.city || "",
          countryName: loc.country || "",
          latitude: loc.latitude || null,
          longitude: loc.longitude || null,
        }));
      }
      if (primaryLocation) {
        return [
          {
            countryIso2: "", // Will be populated from country name
            cityName: primaryLocation.city || "",
            countryName: primaryLocation.country || "",
            latitude: primaryLocation.latitude || null,
            longitude: primaryLocation.longitude || null,
          },
        ];
      }
      return [
        {
          countryIso2: "",
          cityName: "",
          countryName: "",
          latitude: null,
          longitude: null,
        },
      ];
    })(),
  };
}

export function ListingForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel,
  cancelLabel,
  draftName,
}: ListingFormProps) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  const draft = useDraft<FormData>(draftName, currentUser?.id);
  const defaultFormData: FormData = {
    title: "",
    description: "",
    category: "other",
    condition: "good",
    photos: [],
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
    locations: [
      {
        countryIso2: "",
        cityName: "",
        countryName: "",
        latitude: null,
        longitude: null,
      },
    ],
  };

  const form = useAppForm({
    defaultValues: {
      ...defaultFormData,
      ...initialValues,
      ...draft,
    } as FormData,
    onSubmit: async ({ value }) => {
      setSubmitError(null);
      const invalid = validate(value);
      if (invalid) {
        setSubmitError(invalid);
        return;
      }
      try {
        await submit(value);
      } catch (error) {
        console.error("Failed to save listing:", error);
        setSubmitError(
          error instanceof PhotosNotUploaded
            ? t("listings.form.uploadError")
            : (rentalRefusal(t, error) ??
                t("listings.form.saveError", "Failed to save the listing."))
        );
      }
    },
  });

  function validate(value: FormData): string | null {
    if (value.forSale && !(value.price > 0)) {
      return t(
        "listings.form.priceRequired",
        "Enter a price greater than 0 to list the item for sale."
      );
    }
    if (value.category === "vehicle") {
      const maxYear = new Date().getFullYear() + 1;
      const { year } = value.vehicleDetails;
      if (!(year >= MIN_VEHICLE_YEAR && year <= maxYear)) {
        return t(
          "listings.form.invalidYear",
          "Enter a year between {{min}} and {{max}}.",
          { min: MIN_VEHICLE_YEAR, max: maxYear }
        );
      }
    }
    return null;
  }

  async function uploadNewPhotos(): Promise<string[]> {
    try {
      return currentUser ? await uploadPhotos(photoFiles, currentUser.id) : [];
    } catch (error) {
      console.error("Failed to upload photos:", error);
      throw new PhotosNotUploaded();
    }
  }

  async function submit(value: FormData): Promise<void> {
    // Upload new photo files if any
    const uploadedPhotoUrls = [...value.photos, ...(await uploadNewPhotos())];

    const data: CreateListingData = {
      title: value.title,
      description: value.description,
      category: value.category,
      condition: value.condition || null,
      photos: uploadedPhotoUrls.length > 0 ? uploadedPhotoUrls : null,
      status: value.forSale ? "for_sale" : "owned",
      seller_business: value.sellerBusiness,
    };

    // Add vehicle details if category is vehicle
    if (value.category === "vehicle") {
      data.vehicle_details = {
        make: value.vehicleDetails.make,
        model: value.vehicleDetails.model,
        year: value.vehicleDetails.year,
        mileage_km: value.vehicleDetails.mileage_km || undefined,
        // Empty removes it.
        vin: value.vehicleDetails.vin,
        inspection_valid_until:
          value.vehicleDetails.inspection_valid_until || undefined,
        inspection_notes: value.vehicleDetails.inspection_notes || undefined,
        equipment:
          value.vehicleDetails.equipment.length > 0
            ? value.vehicleDetails.equipment
            : undefined,
      };
    }

    // Add sale info if for sale
    if (value.forSale) {
      data.sale = {
        price: value.price,
        currency: value.currency,
        status: "active",
      };
    }

    // Add locations if provided
    const validLocations = value.locations.filter(
      (loc) => loc.cityName || loc.countryName
    );
    if (validLocations.length > 0) {
      data.locations = validLocations.map((loc, index) => ({
        country: loc.countryName || undefined,
        city: loc.cityName || undefined,
        latitude: loc.latitude || undefined,
        longitude: loc.longitude || undefined,
        is_primary: index === 0, // First location is primary
      }));
    }

    await onSubmit(data);
  }

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [currencyChosen, setCurrencyChosen] = useState(
    Boolean(initialValues?.currency) ||
      (draft?.currency ?? defaultFormData.currency) !== defaultFormData.currency
  );
  const [equipmentInput, setEquipmentInput] = useState("");
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);

  const vehicle = draft?.vehicleDetails ?? initialValues?.vehicleDetails;
  const hasMoreVehicle = Boolean(
    vehicle?.vin ||
      vehicle?.inspection_valid_until ||
      vehicle?.inspection_notes ||
      vehicle?.equipment.length
  );

  // Load country ISO2 for locations if we have country names but not ISO2
  // This is needed when editing existing listings
  useEffect(() => {
    const loadCountryIso2 = async () => {
      const locations = form.state.values.locations;
      const needsUpdate = locations.some(
        (loc) => loc.countryName && !loc.countryIso2
      );

      if (needsUpdate) {
        const { getCountryByName } = await import("@/assets/location-data");
        const updatedLocations = await Promise.all(
          locations.map(async (loc) => {
            if (loc.countryName && !loc.countryIso2) {
              const country = await getCountryByName(loc.countryName);
              return {
                ...loc,
                countryIso2: country?.iso2 || "",
              };
            }
            return loc;
          })
        );
        form.setFieldValue("locations", updatedLocations);
      }
    };

    if (initialValues?.locations) {
      loadCountryIso2();
    }
  }, [
    initialValues?.locations,
    form.state.values.locations,
    form.setFieldValue,
  ]);

  useKeepDraft(form.store, draftName, currentUser?.id);

  const isVehicle = useStore(
    form.store,
    (state) => state.values.category === "vehicle"
  );

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      {/* Basic Information */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("listings.form.basicInfo", "Basic Information")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form.AppField name="title">
            {(field) => (
              <field.TextField
                label={t("listings.form.title", "Title")}
                name="title"
                placeholder={t(
                  "listings.form.titlePlaceholder",
                  "e.g. Toyota Camry 2015"
                )}
                required
              />
            )}
          </form.AppField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <form.AppField name="category">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="listing-category">
                    {t("listings.form.category", "Category")}
                  </Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value}
                  >
                    <SelectTrigger className="w-full" id="listing-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(LISTING_CATEGORIES).map(
                        ([key, value]) => (
                          <SelectItem key={key} value={value}>
                            {getListingCategoryLabel(t, value)}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.AppField>

            <form.AppField name="condition">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="listing-condition">
                    {t("listings.form.condition", "Condition")}
                  </Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value || ""}
                  >
                    <SelectTrigger className="w-full" id="listing-condition">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(LISTING_CONDITION).map(([key, value]) => (
                        <SelectItem key={key} value={value}>
                          {getListingConditionLabel(t, value)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.AppField>
          </div>

          <form.AppField name="description">
            {(field) => (
              <field.Textarea
                label={t("listings.form.description", "Description")}
                name="description"
                placeholder={t(
                  "listings.form.descriptionPlaceholder",
                  "Describe your item in detail..."
                )}
                required
                rows={5}
              />
            )}
          </form.AppField>

          <form.AppField name="photos">
            {(field) => (
              <div className="space-y-2">
                <Label>{t("listings.form.photos", "Photos")}</Label>
                <Suspense
                  fallback={
                    <div className="flex h-32 items-center justify-center rounded-lg border-2 border-border border-dashed bg-muted">
                      <p className="text-muted-foreground text-sm">
                        {t("listings.form.loadingGallery", "Loading gallery…")}
                      </p>
                    </div>
                  }
                >
                  <ImageGalleryUpload
                    files={photoFiles}
                    images={field.state.value || []}
                    maxImages={10}
                    onChange={(urls, newFiles) => {
                      setPhotoFiles(newFiles);
                      field.handleChange(urls);
                    }}
                  />
                </Suspense>
                <p className="text-muted-foreground text-xs">
                  {t(
                    "listings.form.photosHint",
                    "You can upload up to 10 photos. Files will be uploaded when you submit the form."
                  )}
                </p>
              </div>
            )}
          </form.AppField>
        </CardContent>
      </Card>

      {/* Vehicle Details */}
      <form.AppField name="category">
        {(categoryField) =>
          categoryField.state.value === "vehicle" && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Car className="h-5 w-5 text-primary" />
                  <CardTitle>
                    {t("listings.form.vehicleDetails", "Vehicle Details")}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <form.AppField name="vehicleDetails.make">
                    {(field) => (
                      <field.TextField
                        label={t("listings.form.make", "Make")}
                        name="vehicleDetails.make"
                        placeholder={t(
                          "listings.form.makePlaceholder",
                          "e.g. Toyota"
                        )}
                        required
                      />
                    )}
                  </form.AppField>

                  <form.AppField name="vehicleDetails.model">
                    {(field) => (
                      <field.TextField
                        label={t("listings.form.model", "Model")}
                        name="vehicleDetails.model"
                        placeholder={t(
                          "listings.form.modelPlaceholder",
                          "e.g. Camry"
                        )}
                        required
                      />
                    )}
                  </form.AppField>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <form.AppField name="vehicleDetails.year">
                    {(field) => (
                      <div className="space-y-2">
                        <Label htmlFor="vehicle-year">
                          {t("listings.form.year", "Year")}
                        </Label>
                        <Input
                          id="vehicle-year"
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          required
                          type="number"
                          value={field.state.value}
                        />
                      </div>
                    )}
                  </form.AppField>

                  <form.AppField name="vehicleDetails.mileage_km">
                    {(field) => (
                      <div className="space-y-2">
                        <Label htmlFor="vehicle-mileage">
                          {t("listings.form.mileage", "Mileage (km)")}
                        </Label>
                        <Input
                          id="vehicle-mileage"
                          inputMode="numeric"
                          min="0"
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          type="number"
                          value={field.state.value || ""}
                        />
                      </div>
                    )}
                  </form.AppField>
                </div>

                <details
                  className="group rounded-xl border border-border px-4"
                  open={hasMoreVehicle}
                >
                  <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-medium text-foreground">
                    {t(
                      "listings.form.moreVehicle",
                      "More about the vehicle (optional)"
                    )}
                    <ChevronDown
                      aria-hidden="true"
                      className="size-4 group-open:rotate-180"
                    />
                  </summary>
                  <div className="space-y-4 pt-2 pb-4">
                    <form.AppField name="vehicleDetails.vin">
                      {(field) => (
                        <field.TextField
                          label={t("listings.form.vin", "VIN")}
                          maxLength={17}
                          name="vehicleDetails.vin"
                        />
                      )}
                    </form.AppField>

                    <form.AppField name="vehicleDetails.inspection_valid_until">
                      {(field) => (
                        <div className="space-y-2">
                          <Label htmlFor="vehicle-inspection">
                            {t(
                              "listings.form.inspectionValidUntil",
                              "Inspection Valid Until"
                            )}
                          </Label>
                          <Input
                            id="vehicle-inspection"
                            onChange={(e) => field.handleChange(e.target.value)}
                            type="date"
                            value={field.state.value}
                          />
                        </div>
                      )}
                    </form.AppField>

                    <form.AppField name="vehicleDetails.inspection_notes">
                      {(field) => (
                        <field.Textarea
                          label={t(
                            "listings.form.inspectionNotes",
                            "Inspection Notes"
                          )}
                          name="vehicleDetails.inspection_notes"
                          rows={3}
                        />
                      )}
                    </form.AppField>

                    <form.AppField name="vehicleDetails.equipment">
                      {(field) => (
                        <div className="space-y-2">
                          <Label>
                            {t("listings.form.equipment", "Equipment")}
                          </Label>
                          <div className="space-y-2">
                            <div className="flex gap-2">
                              <Input
                                onChange={(e) =>
                                  setEquipmentInput(e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (
                                    e.key === "Enter" &&
                                    equipmentInput.trim()
                                  ) {
                                    e.preventDefault();
                                    const current = field.state.value || [];
                                    if (
                                      !current.includes(equipmentInput.trim())
                                    ) {
                                      field.handleChange([
                                        ...current,
                                        equipmentInput.trim(),
                                      ]);
                                    }
                                    setEquipmentInput("");
                                  }
                                }}
                                placeholder={t(
                                  "listings.form.equipmentPlaceholder",
                                  "e.g. GPS, Roof Rack, etc. (Press Enter to add)"
                                )}
                                value={equipmentInput}
                              />
                              <Button
                                onClick={() => {
                                  if (equipmentInput.trim()) {
                                    const current = field.state.value || [];
                                    if (
                                      !current.includes(equipmentInput.trim())
                                    ) {
                                      field.handleChange([
                                        ...current,
                                        equipmentInput.trim(),
                                      ]);
                                    }
                                    setEquipmentInput("");
                                  }
                                }}
                                type="button"
                                variant="outline"
                              >
                                {t("common.add", "Add")}
                              </Button>
                            </div>
                            {field.state.value &&
                              field.state.value.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {field.state.value.map((item) => (
                                    <div
                                      className="flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-sm"
                                      key={item}
                                    >
                                      <span>{item}</span>
                                      <button
                                        aria-label={`${t("common.remove", "Remove")}: ${item}`}
                                        className="-my-1 -mr-1 flex size-8 items-center justify-center text-muted-foreground hover:text-foreground"
                                        onClick={() => {
                                          const current =
                                            field.state.value || [];
                                          field.handleChange(
                                            current.filter((i) => i !== item)
                                          );
                                        }}
                                        type="button"
                                      >
                                        <X className="size-4" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                          </div>
                        </div>
                      )}
                    </form.AppField>
                  </div>
                </details>
              </CardContent>
            </Card>
          )
        }
      </form.AppField>

      {/* Locations */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              <CardTitle>{t("listings.form.locations", "Locations")}</CardTitle>
            </div>
            <form.AppField name="locations">
              {(locationsField) => (
                <Button
                  className="flex items-center gap-2"
                  onClick={() => {
                    const current = locationsField.state.value;
                    locationsField.handleChange([
                      ...current,
                      {
                        countryIso2: "",
                        cityName: "",
                        countryName: "",
                        latitude: null,
                        longitude: null,
                      },
                    ]);
                  }}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Plus className="h-4 w-4" />
                  {t("listings.form.addLocation", "Add Location")}
                </Button>
              )}
            </form.AppField>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <form.AppField name="locations">
            {(locationsField) => (
              <>
                {locationsField.state.value.map((location, index) => (
                  <LocationItem
                    canRemove={locationsField.state.value.length > 1}
                    index={index}
                    // Stays open while the city is being chosen.
                    // biome-ignore lint/suspicious/noArrayIndexKey: places have no id.
                    key={index}
                    location={location}
                    onRemove={() => {
                      const current = locationsField.state.value;
                      locationsField.handleChange(
                        current.filter((_, i) => i !== index)
                      );
                    }}
                    onUpdate={(updatedLocation) => {
                      const current = locationsField.state.value;
                      const newLocations = [...current];
                      newLocations[index] = updatedLocation;
                      locationsField.handleChange(newLocations);
                      const currency = CURRENCY_OF[updatedLocation.countryIso2];
                      if (index === 0 && currency && !currencyChosen) {
                        form.setFieldValue("currency", currency);
                      }
                    }}
                  />
                ))}

                {/* Map Preview */}
                {locationsField.state.value.some(
                  (loc) => loc.latitude !== null && loc.longitude !== null
                ) && (
                  <div className="mt-4">
                    <Label className="mb-2 block">
                      {t("listings.form.mapPreview", "Map Preview")}
                    </Label>
                    <Suspense
                      fallback={
                        <div className="flex h-[300px] items-center justify-center rounded-lg border bg-muted/50">
                          <p className="text-muted-foreground text-sm">
                            {t("common.loadingMap", "Loading map…")}
                          </p>
                        </div>
                      }
                    >
                      <LocationsMap
                        height="300px"
                        locations={locationsField.state.value.map(
                          (loc, idx) => ({
                            cityName: loc.cityName,
                            countryName: loc.countryName,
                            latitude: loc.latitude,
                            longitude: loc.longitude,
                            isPrimary: idx === 0,
                          })
                        )}
                      />
                    </Suspense>
                  </div>
                )}
              </>
            )}
          </form.AppField>
        </CardContent>
      </Card>

      {/* Sale Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("listings.form.saleSettings", "Sale Settings")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form.AppField name="forSale">
            {(field) => (
              <fieldset className="space-y-2">
                <legend className="mb-2 font-medium text-foreground text-sm">
                  {t(
                    "listings.form.whatNext",
                    "What do you want to do with it?"
                  )}
                </legend>
                {[
                  {
                    sale: true,
                    label: t(
                      "listings.form.listForSale",
                      "List this item for sale in the marketplace"
                    ),
                  },
                  {
                    sale: false,
                    label: isVehicle
                      ? t("listings.form.onlySaveVehicle", "Only save it")
                      : t(
                          "listings.form.onlySave",
                          "Only save it. You can set up lending afterwards."
                        ),
                  },
                ].map(({ sale, label }) => (
                  <label
                    className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-border px-4 py-2 text-foreground has-checked:border-primary"
                    key={label}
                  >
                    <input
                      checked={field.state.value === sale}
                      className="size-5 shrink-0 accent-primary"
                      name="forSale"
                      onChange={() => field.handleChange(sale)}
                      type="radio"
                    />
                    {label}
                  </label>
                ))}
              </fieldset>
            )}
          </form.AppField>

          <form.AppField name="sellerBusiness">
            {(field) => (
              <field.Checkbox
                helperText={t("listings.form.businessHint")}
                label={t("listings.form.business")}
                name="sellerBusiness"
              />
            )}
          </form.AppField>

          <form.AppField name="forSale">
            {(forSaleField) =>
              forSaleField.state.value && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <form.AppField name="price">
                      {(field) => (
                        <div className="space-y-2">
                          <Label htmlFor="listing-price">
                            {t("listings.form.price", "Price")}
                          </Label>
                          <Input
                            id="listing-price"
                            inputMode="decimal"
                            min="0"
                            onChange={(e) =>
                              field.handleChange(Number(e.target.value))
                            }
                            required
                            step="any"
                            type="number"
                            value={field.state.value || ""}
                          />
                        </div>
                      )}
                    </form.AppField>

                    <form.AppField name="currency">
                      {(field) => (
                        <CurrencySelect
                          label={t("listings.form.currency", "Currency")}
                          onChange={(value) => {
                            setCurrencyChosen(true);
                            field.handleChange(value);
                          }}
                          required
                          value={field.state.value as CurrencyCode}
                        />
                      )}
                    </form.AppField>
                  </div>
                </div>
              )
            }
          </form.AppField>
        </CardContent>
      </Card>

      {submitError && <ErrorMessage message={submitError} />}

      {/* Submit */}
      <form.Subscribe
        selector={(state) => [state.canSubmit, state.isSubmitting]}
      >
        {([canSubmit, isSubmitting]) => (
          <div className="flex flex-wrap gap-3">
            {onCancel && (
              <Button
                disabled={isSubmitting}
                onClick={onCancel}
                type="button"
                variant="outline"
              >
                {cancelLabel || t("common.cancel", "Cancel")}
              </Button>
            )}
            <form.SubmitButton
              disabled={!canSubmit || isSubmitting}
              loading={isSubmitting}
            >
              {isSubmitting ? t("common.saving", "Saving...") : submitLabel}
            </form.SubmitButton>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
