import { Car, DollarSign, MapPin, Package, Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppForm } from "@/components/forms/form-context";
import { ImageGalleryUpload } from "@/components/forms/image-gallery-upload";
import {
  type LocationData,
  LocationSelect,
} from "@/components/forms/user/location-select";
import { LocationsMap } from "@/components/maps/locations-map";
import { useAuth } from "@/contexts/auth/auth-context";
import { FileUploadService } from "@/services/file-upload/file-upload-service";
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
import type { CreateListingData, ListingWithDetails } from "@/types/listings";
import { LISTING_CATEGORIES, LISTING_CONDITION } from "@/types/listings";

// Location item component using LocationSelect
const LocationItem: React.FC<{
  location: LocationData;
  index: number;
  onUpdate: (location: LocationData) => void;
  onRemove: () => void;
  canRemove: boolean;
}> = ({ location, index, onUpdate, onRemove, canRemove }) => (
  <div className="flex items-start gap-2">
    <div className="min-w-0 flex-1">
      <LocationSelect
        className="w-full"
        label={index === 0 ? "Primary Location" : `Location ${index + 1}`}
        onChange={(value) => {
          if (typeof value === "object" && "countryIso2" in value) {
            onUpdate(value);
          }
        }}
        placeholder="Search country or city..."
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
    locations:
      listing.locations && listing.locations.length > 0
        ? listing.locations.map((loc) => ({
            countryIso2: "", // Will be populated from country name
            cityName: loc.city || "",
            countryName: loc.country || "",
            latitude: loc.latitude || null,
            longitude: loc.longitude || null,
          }))
        : primaryLocation
          ? [
              {
                countryIso2: "", // Will be populated from country name
                cityName: primaryLocation.city || "",
                countryName: primaryLocation.country || "",
                latitude: primaryLocation.latitude || null,
                longitude: primaryLocation.longitude || null,
              },
            ]
          : [
              {
                countryIso2: "",
                cityName: "",
                countryName: "",
                latitude: null,
                longitude: null,
              },
            ],
  };
}

export function ListingForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel = "Create Listing",
  cancelLabel = "Cancel",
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
          const newUrls = uploadedFiles.map((file) => file.url);
          uploadedPhotoUrls = [...uploadedPhotoUrls, ...newUrls];
        } catch (error) {
          console.error("Failed to upload photos:", error);
          throw new Error("Failed to upload photos. Please try again.");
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
    },
  });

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialValues?.locations]);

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
            <CardTitle>Basic Information</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form.AppField name="title">
            {(field) => (
              <field.TextField
                label="Title"
                name="title"
                placeholder="e.g. Toyota Camry 2015"
                required
              />
            )}
          </form.AppField>

          <div className="grid grid-cols-2 gap-4">
            <form.AppField name="category">
              {(field) => (
                <div className="space-y-2">
                  <Label>Category</Label>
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
                  <Label>Condition</Label>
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
                label="Description"
                name="description"
                placeholder="Describe your item in detail..."
                required
                rows={5}
              />
            )}
          </form.AppField>

          <form.AppField name="photos">
            {(field) => (
              <div className="space-y-2">
                <Label>Photos</Label>
                <ImageGalleryUpload
                  files={photoFiles}
                  images={field.state.value || []}
                  maxImages={10}
                  onChange={(urls, newFiles) => {
                    setPhotoFiles(newFiles);
                    field.handleChange(urls);
                  }}
                />
                <p className="text-muted-foreground text-xs">
                  You can upload up to 10 photos. Files will be uploaded when
                  you submit the form.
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
                  <CardTitle>Vehicle Details</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <form.AppField name="vehicleDetails.make">
                    {(field) => (
                      <field.TextField
                        label="Make"
                        name="vehicleDetails.make"
                        placeholder="e.g. Toyota"
                        required
                      />
                    )}
                  </form.AppField>

                  <form.AppField name="vehicleDetails.model">
                    {(field) => (
                      <field.TextField
                        label="Model"
                        name="vehicleDetails.model"
                        placeholder="e.g. Camry"
                        required
                      />
                    )}
                  </form.AppField>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <form.AppField name="vehicleDetails.year">
                    {(field) => (
                      <div className="space-y-2">
                        <Label>Year</Label>
                        <Input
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
                        <Label>Mileage (km)</Label>
                        <Input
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
                      label="VIN"
                      maxLength={17}
                      name="vehicleDetails.vin"
                    />
                  )}
                </form.AppField>

                <form.AppField name="vehicleDetails.inspection_valid_until">
                  {(field) => (
                    <div className="space-y-2">
                      <Label>Inspection Valid Until</Label>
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
                      label="Inspection Notes"
                      name="vehicleDetails.inspection_notes"
                      rows={3}
                    />
                  )}
                </form.AppField>

                <form.AppField name="vehicleDetails.equipment">
                  {(field) => (
                    <div className="space-y-2">
                      <Label>Equipment</Label>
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
                            placeholder="e.g. GPS, Roof Rack, etc. (Press Enter to add)"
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
                            Add
                          </Button>
                        </div>
                        {field.state.value && field.state.value.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {field.state.value.map((item, index) => (
                              <div
                                className="flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-sm"
                                key={index}
                              >
                                <span>{item}</span>
                                <button
                                  className="text-muted-foreground hover:text-foreground"
                                  onClick={() => {
                                    const current = field.state.value || [];
                                    field.handleChange(
                                      current.filter((_, i) => i !== index)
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
              <CardTitle>Locations</CardTitle>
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
                  Add Location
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
                    }}
                  />
                ))}

                {/* Map Preview */}
                {locationsField.state.value.some(
                  (loc) => loc.latitude !== null && loc.longitude !== null
                ) && (
                  <div className="mt-4">
                    <Label className="mb-2 block">Map Preview</Label>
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
            <CardTitle>Sale Settings</CardTitle>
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
                  List this item for sale in the marketplace
                </Label>
              </div>
            )}
          </form.AppField>

          <form.AppField name="forSale">
            {(forSaleField) =>
              forSaleField.state.value && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <form.AppField name="price">
                      {(field) => (
                        <div className="space-y-2">
                          <Label>Price</Label>
                          <Input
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
                        <div className="space-y-2">
                          <Label>Currency</Label>
                          <Select
                            onValueChange={(value) => field.handleChange(value)}
                            value={field.state.value}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="CZK">CZK</SelectItem>
                              <SelectItem value="EUR">EUR</SelectItem>
                              <SelectItem value="USD">USD</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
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
                          Feature as top listing (premium placement)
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
                {cancelLabel}
              </Button>
            )}
            <form.SubmitButton
              disabled={!canSubmit || isSubmitting}
              loading={isSubmitting}
            >
              {isSubmitting ? "Saving..." : submitLabel}
            </form.SubmitButton>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
