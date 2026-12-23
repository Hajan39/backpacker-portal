import { Car, DollarSign, MapPin, Package, Plus, X } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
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
import { FileUploadService } from "@/services/file-upload/file-upload-service";
import type { CreateListingData, ListingWithDetails } from "@/types/listings";
import { LISTING_CATEGORIES, LISTING_CONDITION } from "@/types/listings";
import type { CurrencyCode } from "@/utils/currency";

const MIN_VEHICLE_YEAR = 1900;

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
          className="mt-7 h-7 w-7 shrink-0 p-0 text-destructive hover:text-destructive"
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
  price: number;
  currency: string;
  isTop: boolean;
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
    price: listing.sale?.price || 0,
    currency: listing.sale?.currency || "CZK",
    isTop: listing.sale?.is_top ?? false,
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
}: ListingFormProps) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const fileUploadService = new FileUploadService();

  const defaultFormData: FormData = {
    title: "",
    description: "",
    category: "other",
    condition: "good",
    photos: [],
    forSale: false,
    price: 0,
    currency: "CZK",
    isTop: false,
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
          error instanceof Error && error.message
            ? error.message
            : t("listings.form.saveError", "Failed to save the listing.")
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

  async function submit(value: FormData): Promise<void> {
    // Upload new photo files if any
    let uploadedPhotoUrls: string[] = [...value.photos];

    if (photoFiles.length > 0 && currentUser) {
      try {
        const uploadedFiles = await fileUploadService.uploadFiles(
          photoFiles,
          currentUser.id,
          t,
          "listings"
        );
        if (uploadedFiles.length < photoFiles.length) {
          throw new Error("Some photos were not uploaded");
        }
        const newUrls = uploadedFiles.map((file) => file.url);
        uploadedPhotoUrls = [...uploadedPhotoUrls, ...newUrls];
      } catch (error) {
        console.error("Failed to upload photos:", error);
        throw new Error(
          t(
            "listings.form.uploadError",
            "Failed to upload photos. Please try again."
          )
        );
      }
    }

    const data: CreateListingData = {
      title: value.title,
      description: value.description,
      category: value.category,
      condition: value.condition || null,
      photos: uploadedPhotoUrls.length > 0 ? uploadedPhotoUrls : null,
      status: value.forSale ? "for_sale" : "owned",
    };

    // Add vehicle details if category is vehicle
    if (value.category === "vehicle") {
      data.vehicle_details = {
        make: value.vehicleDetails.make,
        model: value.vehicleDetails.model,
        year: value.vehicleDetails.year,
        mileage_km: value.vehicleDetails.mileage_km || undefined,
        vin: value.vehicleDetails.vin || undefined,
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
        is_top: value.isTop || undefined,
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
  const [equipmentInput, setEquipmentInput] = useState("");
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
                  <Label>{t("listings.form.category", "Category")}</Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(LISTING_CATEGORIES).map(
                        ([key, value]) => (
                          <SelectItem
                            className="capitalize"
                            key={key}
                            value={value}
                          >
                            {value.replace("_", " ")}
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
                  <Label>{t("listings.form.condition", "Condition")}</Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value || ""}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(LISTING_CONDITION).map(([key, value]) => (
                        <SelectItem
                          className="capitalize"
                          key={key}
                          value={value}
                        >
                          {value}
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
                        Loading gallery…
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
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          type="number"
                          value={field.state.value}
                        />
                      </div>
                    )}
                  </form.AppField>
                </div>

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
                      <Label>
                        {t(
                          "listings.form.inspectionValidUntil",
                          "Inspection Valid Until"
                        )}
                      </Label>
                      <Input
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
                      <Label>{t("listings.form.equipment", "Equipment")}</Label>
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <Input
                            onChange={(e) => setEquipmentInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && equipmentInput.trim()) {
                                e.preventDefault();
                                const current = field.state.value || [];
                                if (!current.includes(equipmentInput.trim())) {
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
                                if (!current.includes(equipmentInput.trim())) {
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
                        {field.state.value && field.state.value.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {field.state.value.map((item) => (
                              <div
                                className="flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-sm"
                                key={item}
                              >
                                <span>{item}</span>
                                <button
                                  className="text-muted-foreground hover:text-foreground"
                                  onClick={() => {
                                    const current = field.state.value || [];
                                    field.handleChange(
                                      current.filter((i) => i !== item)
                                    );
                                  }}
                                  type="button"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </form.AppField>
              </CardContent>
            </Card>
          )
        }
      </form.AppField>

      {/* Locations */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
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
                    key={`${location.countryName}-${location.cityName}-${index}`}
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
                            Loading map…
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
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={field.state.value}
                  id="forSale"
                  onCheckedChange={(checked) =>
                    field.handleChange(checked as boolean)
                  }
                />
                <Label className="cursor-pointer font-normal" htmlFor="forSale">
                  {t(
                    "listings.form.listForSale",
                    "List this item for sale in the marketplace"
                  )}
                </Label>
              </div>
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

                    <form.AppField name="currency">
                      {(field) => (
                        <CurrencySelect
                          label={t("listings.form.currency", "Currency")}
                          onChange={(value) => field.handleChange(value)}
                          required
                          value={field.state.value as CurrencyCode}
                        />
                      )}
                    </form.AppField>
                  </div>

                  <form.AppField name="isTop">
                    {(field) => (
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={field.state.value}
                          id="isTop"
                          onCheckedChange={(checked) =>
                            field.handleChange(checked as boolean)
                          }
                        />
                        <Label
                          className="cursor-pointer font-normal"
                          htmlFor="isTop"
                        >
                          {t(
                            "listings.form.featureAsTop",
                            "Feature as top listing (premium placement)"
                          )}
                        </Label>
                      </div>
                    )}
                  </form.AppField>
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
          <div className="flex gap-3">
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
