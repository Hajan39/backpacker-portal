import { useStore } from "@tanstack/react-form";
import { ChevronDown, Plus, X } from "lucide-react";
import { lazy, type ReactNode, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CurrencySelect } from "@/components/forms/currency-select";
import { useAppForm } from "@/components/forms/form-context";
import { withTyped } from "@/components/forms/steps/form-step";
import { StepForm } from "@/components/forms/steps/step-form";
import {
  StepSummary,
  type SummaryRow,
} from "@/components/forms/steps/step-summary";
import { useFormSteps } from "@/components/forms/steps/use-form-steps";
import { WordList } from "@/components/forms/steps/word-list";
import {
  type LocationData,
  LocationSelect,
} from "@/components/forms/user/location-select";
import { Button } from "@/components/ui/button";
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
import { type CurrencyCode, formatPrice } from "@/utils/currency";
import { countryName } from "@/utils/job-format";
import {
  getListingCategoryLabel,
  getListingConditionLabel,
} from "@/utils/listing-labels";
import { formatDay } from "@/utils/local-date";
import { rentalRefusal } from "@/utils/rental-refusal";
import {
  emptyListing,
  type ListingField,
  type ListingValues,
  listingProblems,
  listingSteps,
  NO_PLACE,
  PhotosNotUploaded,
  refusedListingField,
} from "./listing-steps";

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

/** What not everybody knows by heart. Open when something is filled in. */
function VehicleExtras({
  open,
  children,
}: {
  open: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  // Decided once: it must not close while the last field is being emptied.
  const [startsOpen] = useState(open);
  return (
    <details
      className="group rounded-xl border border-border px-4"
      open={startsOpen}
    >
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-medium text-foreground">
        {t("listings.form.moreVehicle", "More about the vehicle (optional)")}
        <ChevronDown
          aria-hidden="true"
          className="size-4 group-open:rotate-180"
        />
      </summary>
      <div className="space-y-4 pt-2 pb-4">{children}</div>
    </details>
  );
}

type ListingFormProps = {
  initialValues?: Partial<ListingValues>;
  onSubmit: (data: CreateListingData) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  /** Keep what is written under this name until it is saved. */
  draftName?: string;
  /** Every step opens at once and saves. */
  editing?: boolean;
};

// Helper function to convert ListingWithDetails to FormData
export function listingToFormData(
  listing: ListingWithDetails
): Partial<ListingValues> {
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
      : emptyListing().vehicleDetails,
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
      return [NO_PLACE];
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
  editing = false,
}: ListingFormProps) {
  const { t, i18n } = useTranslation();
  const { currentUser } = useAuth();

  const draft = useDraft<ListingValues>(draftName, currentUser?.id);
  const empty = emptyListing();

  const form = useAppForm({
    defaultValues: {
      ...empty,
      ...initialValues,
      ...draft,
    } as ListingValues,
    onSubmit: async ({ value }) => {
      setRefusal(null);
      try {
        await submit(value);
      } catch (error) {
        console.error("Failed to save listing:", error);
        setRefusal({
          field: refusedListingField(error, value.category === "vehicle"),
          text:
            error instanceof PhotosNotUploaded
              ? t("listings.form.uploadError")
              : (rentalRefusal(t, error) ??
                t("listings.form.saveError", "Failed to save the listing.")),
        });
      }
    },
  });

  async function uploadNewPhotos(): Promise<string[]> {
    try {
      return currentUser ? await uploadPhotos(photoFiles, currentUser.id) : [];
    } catch (error) {
      console.error("Failed to upload photos:", error);
      throw new PhotosNotUploaded();
    }
  }

  async function submit(value: ListingValues): Promise<void> {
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
      const equipment = withTyped(
        value.vehicleDetails.equipment,
        value.typedEquipment
      );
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
        equipment: equipment.length > 0 ? equipment : undefined,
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

  const [refusal, setRefusal] = useState<{
    text: string;
    field?: ListingField;
  } | null>(null);
  const [currencyChosen, setCurrencyChosen] = useState(
    Boolean(initialValues?.currency) ||
      (draft?.currency ?? empty.currency) !== empty.currency
  );
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);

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

  const values = useStore(form.store, (state) => state.values);
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const { vehicleDetails: vehicle } = values;
  const isVehicle = values.category === "vehicle";
  const steps = useFormSteps<ListingField>({
    steps: listingSteps(t, isVehicle, editing),
    problems: listingProblems(t, values),
    editing,
    resumed: Boolean(draft),
  });
  const categoryProblem = steps.problem("category");
  const photosLost = values.newPhotos > 0 && photoFiles.length === 0;

  const photosStep = (
    <>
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
                  form.setFieldValue("newPhotos", newFiles.length);
                  field.handleChange(urls);
                }}
              />
            </Suspense>
            <p className="text-muted-foreground text-xs">
              {photosLost
                ? t("listings.form.photosLost")
                : t(
                    "listings.form.photosHint",
                    "You can upload up to 10 photos. Files will be uploaded when you submit the form."
                  )}
            </p>
          </div>
        )}
      </form.AppField>
      <form.AppField name="category">
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor="listing-category" required>
              {t("listings.form.category", "Category")}
            </Label>
            <Select
              onValueChange={(value) => field.handleChange(value)}
              value={field.state.value}
            >
              <SelectTrigger
                aria-describedby={categoryProblem && "listing-category-error"}
                aria-invalid={Boolean(categoryProblem)}
                aria-required="true"
                className="w-full"
                id="listing-category"
              >
                <SelectValue
                  placeholder={t(
                    "jobs.create.placeholders.category",
                    "Select category"
                  )}
                />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(LISTING_CATEGORIES).map(([key, value]) => (
                  <SelectItem key={key} value={value}>
                    {getListingCategoryLabel(t, value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {categoryProblem && (
              <p
                className="text-danger text-sm"
                id="listing-category-error"
                role="alert"
              >
                {categoryProblem}
              </p>
            )}
          </div>
        )}
      </form.AppField>
    </>
  );

  const title = (
    <form.AppField name="title">
      {(field) => (
        <field.TextField
          error={steps.problem("title")}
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
  );

  const condition = (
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
  );

  const description = (
    <form.AppField name="description">
      {(field) => (
        <field.Textarea
          error={steps.problem("description")}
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
  );

  const vehicleStep = (
    <>
      {title}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <form.AppField name="vehicleDetails.make">
          {(field) => (
            <field.TextField
              error={steps.problem("vehicleDetails.make")}
              label={t("listings.form.make", "Make")}
              name="vehicleDetails.make"
              placeholder={t("listings.form.makePlaceholder", "e.g. Toyota")}
              required
            />
          )}
        </form.AppField>
        <form.AppField name="vehicleDetails.model">
          {(field) => (
            <field.TextField
              error={steps.problem("vehicleDetails.model")}
              label={t("listings.form.model", "Model")}
              name="vehicleDetails.model"
              placeholder={t("listings.form.modelPlaceholder", "e.g. Camry")}
              required
            />
          )}
        </form.AppField>
        <form.AppField name="vehicleDetails.year">
          {(field) => (
            <field.TextField
              error={steps.problem("vehicleDetails.year")}
              id="vehicle-year"
              inputMode="numeric"
              label={t("listings.form.year", "Year")}
              name="vehicleDetails.year"
              onChange={(e) => field.handleChange(Number(e.target.value))}
              required
              type="number"
            />
          )}
        </form.AppField>
        <form.AppField name="vehicleDetails.mileage_km">
          {(field) => (
            <field.TextField
              error={steps.problem("vehicleDetails.mileage_km")}
              id="vehicle-mileage"
              inputMode="numeric"
              label={t("listings.form.mileage", "Mileage (km)")}
              min="0"
              name="vehicleDetails.mileage_km"
              onChange={(e) => field.handleChange(Number(e.target.value))}
              type="number"
              value={field.state.value || ""}
            />
          )}
        </form.AppField>
      </div>
      {condition}
    </>
  );

  const equipmentStep = (
    <>
      <WordList
        label={t("listings.form.equipment", "Equipment")}
        onChange={(words) =>
          form.setFieldValue("vehicleDetails.equipment", words)
        }
        onTyped={(typed) => form.setFieldValue("typedEquipment", typed)}
        placeholder={t(
          "listings.form.equipmentPlaceholder",
          "e.g. GPS, Roof Rack, etc. (Press Enter to add)"
        )}
        typed={values.typedEquipment}
        words={vehicle.equipment}
      />
      {description}
      <VehicleExtras
        open={Boolean(
          vehicle.vin ||
            vehicle.inspection_valid_until ||
            vehicle.inspection_notes
        )}
      >
        <form.AppField name="vehicleDetails.inspection_valid_until">
          {(field) => (
            <field.TextField
              id="vehicle-inspection"
              label={t(
                "listings.form.inspectionValidUntil",
                "Inspection Valid Until"
              )}
              name="vehicleDetails.inspection_valid_until"
              type="date"
            />
          )}
        </form.AppField>
        <form.AppField name="vehicleDetails.inspection_notes">
          {(field) => (
            <field.Textarea
              label={t("listings.form.inspectionNotes", "Inspection Notes")}
              name="vehicleDetails.inspection_notes"
              rows={3}
            />
          )}
        </form.AppField>
        <form.AppField name="vehicleDetails.vin">
          {(field) => (
            <field.TextField
              label={t("listings.form.vin", "VIN")}
              maxLength={17}
              name="vehicleDetails.vin"
            />
          )}
        </form.AppField>
      </VehicleExtras>
    </>
  );

  const priceStep = (
    <>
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

            <Button
              className="gap-2"
              onClick={() =>
                locationsField.handleChange([
                  ...locationsField.state.value,
                  NO_PLACE,
                ])
              }
              type="button"
              variant="outline"
            >
              <Plus className="size-4" />
              {t("listings.form.addLocation", "Add Location")}
            </Button>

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
                    locations={locationsField.state.value.map((loc, idx) => ({
                      cityName: loc.cityName,
                      countryName: loc.countryName,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                      isPrimary: idx === 0,
                    }))}
                  />
                </Suspense>
              </div>
            )}
          </>
        )}
      </form.AppField>
      <form.AppField name="forSale">
        {(field) => (
          <fieldset className="space-y-2">
            <legend className="mb-2 font-medium text-foreground text-sm">
              {t("listings.form.whatNext", "What do you want to do with it?")}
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

      {values.forSale && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <form.AppField name="price">
            {(field) => (
              <field.TextField
                error={steps.problem("price")}
                id="listing-price"
                inputMode="decimal"
                label={t("listings.form.price", "Price")}
                min="0"
                name="price"
                onChange={(e) => field.handleChange(Number(e.target.value))}
                required
                step="any"
                type="number"
                value={field.state.value || ""}
              />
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
                value={field.state.value as CurrencyCode}
              />
            )}
          </form.AppField>
        </div>
      )}
      <form.AppField name="sellerBusiness">
        {(field) => (
          <field.Checkbox
            helperText={t("listings.form.businessHint")}
            label={t("listings.form.business")}
            name="sellerBusiness"
          />
        )}
      </form.AppField>
    </>
  );

  const place = values.locations
    .map(({ cityName, countryIso2, countryName: country }) =>
      [
        cityName,
        countryIso2 ? countryName(countryIso2, i18n.language) : country,
      ]
        .filter(Boolean)
        .join(", ")
    )
    .filter(Boolean)
    .join("\n");
  const aboutTitle: SummaryRow = [
    t("listings.form.title", "Title"),
    values.title,
  ];
  const aboutCondition: SummaryRow = [
    t("listings.form.condition", "Condition"),
    values.condition && getListingConditionLabel(t, values.condition),
  ];
  const aboutDescription: SummaryRow = [
    t("listings.form.description", "Description"),
    values.description,
  ];
  const checkStep = (
    <StepSummary
      rows={{
        photos: [
          [
            t("listings.form.photos", "Photos"),
            photosLost
              ? t("listings.form.photosLost")
              : String(values.photos.length + photoFiles.length),
          ],
          [
            t("listings.form.category", "Category"),
            getListingCategoryLabel(t, values.category),
          ],
        ],
        thing: [aboutTitle, aboutCondition, aboutDescription],
        vehicle: [
          aboutTitle,
          [t("listings.form.make", "Make"), vehicle.make],
          [t("listings.form.model", "Model"), vehicle.model],
          [t("listings.form.year", "Year"), vehicle.year],
          [
            t("listings.form.mileage", "Mileage (km)"),
            vehicle.mileage_km > 0 &&
              vehicle.mileage_km.toLocaleString(i18n.language),
          ],
          aboutCondition,
        ],
        equipment: [
          [
            t("listings.form.equipment", "Equipment"),
            withTyped(vehicle.equipment, values.typedEquipment).join(", "),
          ],
          aboutDescription,
          [
            t("listings.form.inspectionValidUntil", "Inspection Valid Until"),
            vehicle.inspection_valid_until &&
              formatDay(vehicle.inspection_valid_until, i18n.language),
          ],
          [
            t("listings.form.inspectionNotes", "Inspection Notes"),
            vehicle.inspection_notes,
          ],
          [t("listings.form.vin", "VIN"), vehicle.vin],
        ],
        price: [
          [
            t("listings.form.price", "Price"),
            values.forSale
              ? formatPrice(values.price, values.currency, i18n.language)
              : t("listings.form.onlySaveVehicle", "Only save it"),
          ],
          [
            t("listings.form.business"),
            values.sellerBusiness && t("steps.yes"),
          ],
          [t("listings.form.locations", "Locations"), place],
        ],
      }}
      steps={steps}
    />
  );

  const content: Record<string, ReactNode> = {
    photos: photosStep,
    thing: (
      <>
        {title}
        {condition}
        {description}
      </>
    ),
    vehicle: vehicleStep,
    equipment: equipmentStep,
    price: priceStep,
    check: checkStep,
  };

  return (
    <StepForm
      cancelLabel={cancelLabel}
      error={refusal?.text}
      errorField={refusal?.field}
      onCancel={onCancel}
      onSend={() => void form.handleSubmit()}
      sending={isSubmitting}
      steps={steps}
      submitLabel={submitLabel ?? t("common.save", "Save")}
    >
      {content[steps.step.name]}
    </StepForm>
  );
}
