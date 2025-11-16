import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getCountryByName } from "../../../assets/location-data";
import {
  useCitiesByCountry,
  useCountries,
} from "../../../hooks/use-location-data";
import { updateListing } from "../../../services/listings/listings-service";
import type {
  ListingWithDetails,
  UpdateListingData,
} from "../../../types/listings";
import {
  LISTING_CATEGORIES,
  LISTING_STATUS,
  type ListingStatus,
} from "../../../types/listings";
import { ErrorMessage } from "../../common/error-message";
import { Input } from "../../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../ui/select";
import { Textarea } from "../../ui/textarea";

interface EditListingFormProps {
  listing: ListingWithDetails;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function EditListingForm({
  listing,
  onSuccess,
  onCancel,
}: EditListingFormProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  // TanStack Query mutation
  const updateListingMutation = useMutation({
    mutationFn: async (data: UpdateListingData) =>
      updateListing(listing.id, data),
    onSuccess: () => {
      onSuccess?.();
      navigate({ to: "/marketplace/listings/my" });
    },
    onError: (error) => {
      console.error("Error updating listing:", error);
    },
  });

  const [formData, setFormData] = useState<UpdateListingData>({
    title: listing.title,
    description: listing.description,
    category: listing.category,
    status: listing.status || undefined,
    vehicle_details: listing.vehicle_details
      ? {
          make: listing.vehicle_details.make,
          model: listing.vehicle_details.model,
          year: listing.vehicle_details.year,
          mileage_km: listing.vehicle_details.mileage_km,
        }
      : undefined,
    sale: listing.sale
      ? {
          price: listing.sale.price,
          currency: listing.sale.currency,
        }
      : undefined,
    locations: listing.locations || [],
  });

  // Location state for country/city selection
  const [locationState, setLocationState] = useState({
    countryIso2: "",
    cityName: "",
    countryName: "",
  });

  // Load location data
  const { countries, loading: countriesLoading } = useCountries();
  const { cities, loading: citiesLoading } = useCitiesByCountry(
    locationState.countryIso2 || null
  );

  useEffect(() => {
    setFormData({
      title: listing.title,
      description: listing.description,
      category: listing.category,
      status: listing.status || undefined,
      vehicle_details: listing.vehicle_details
        ? {
            make: listing.vehicle_details.make,
            model: listing.vehicle_details.model,
            year: listing.vehicle_details.year,
            mileage_km: listing.vehicle_details.mileage_km,
          }
        : undefined,
      sale: listing.sale
        ? {
            price: listing.sale.price,
            currency: listing.sale.currency,
          }
        : undefined,
      locations: listing.locations || [],
    });

    // Update location state
    const primaryLocation = listing.locations?.[0] || listing.primary_location;
    if (primaryLocation) {
      // Load country asynchronously
      getCountryByName(primaryLocation.country || "").then((countryEntry) => {
        const countryIso2 = countryEntry?.iso2 || "";
        const cityName = primaryLocation.city || "";
        setLocationState({
          countryIso2,
          cityName,
          countryName: primaryLocation.country || "",
        });
      });
    } else {
      setLocationState({
        countryIso2: "",
        cityName: "",
        countryName: "",
      });
    }
  }, [listing]);

  const isVehicle = formData.category === LISTING_CATEGORIES.VEHICLE;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title?.trim()) {
      updateListingMutation.reset();
      return;
    }

    updateListingMutation.mutate(formData);
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      navigate({ to: "/marketplace/listings/my" });
    }
  };

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      {/* Status */}
      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Status
        </label>
        <Select
          onValueChange={(value) =>
            setFormData({ ...formData, status: value as ListingStatus })
          }
          value={formData.status || "ACTIVE"}
        >
          <option value={LISTING_STATUS.FOR_SALE}>
            {t("listings.status.for_sale")}
          </option>
          <option value={LISTING_STATUS.PENDING_TRANSFER}>
            {t("listings.status.pending_transfer")}
          </option>
          <option value={LISTING_STATUS.SOLD}>
            {t("listings.status.sold")}
          </option>
          <option value={LISTING_STATUS.DELETED}>
            {t("listings.status.cancelled")}
          </option>
        </Select>
      </div>

      {/* Title */}
      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Title *
        </label>
        <Input
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          required
          type="text"
          value={formData.title || ""}
        />
      </div>

      {/* Description */}
      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Description *
        </label>
        <Textarea
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          required
          rows={4}
          value={formData.description || ""}
        />
      </div>

      {/* Vehicle-specific fields */}
      {isVehicle && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block font-medium text-gray-700 text-sm">
                Make
              </label>
              <Input
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    vehicle_details: {
                      ...formData.vehicle_details,
                      make: e.target.value || "",
                      model: formData.vehicle_details?.model || "",
                      year: formData.vehicle_details?.year || 0,
                      mileage_km: formData.vehicle_details?.mileage_km || 0,
                    },
                  })
                }
                type="text"
                value={formData.vehicle_details?.make || ""}
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-gray-700 text-sm">
                Model
              </label>
              <Input
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    vehicle_details: {
                      ...formData.vehicle_details,
                      make: formData.vehicle_details?.make || "",
                      model: e.target.value || "",
                      year: formData.vehicle_details?.year || 0,
                      mileage_km: formData.vehicle_details?.mileage_km || 0,
                    },
                  })
                }
                type="text"
                value={formData.vehicle_details?.model || ""}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block font-medium text-gray-700 text-sm">
                Year
              </label>
              <Input
                max="2100"
                min="1900"
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    vehicle_details: {
                      ...formData.vehicle_details,
                      make: formData.vehicle_details?.make || "",
                      model: formData.vehicle_details?.model || "",
                      year: e.target.value ? Number(e.target.value) : 0,
                      mileage_km: formData.vehicle_details?.mileage_km || 0,
                    },
                  })
                }
                type="number"
                value={formData.vehicle_details?.year || ""}
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-gray-700 text-sm">
                Mileage (km)
              </label>
              <Input
                min="0"
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    vehicle_details: {
                      ...formData.vehicle_details,
                      make: formData.vehicle_details?.make || "",
                      model: formData.vehicle_details?.model || "",
                      year: formData.vehicle_details?.year || 0,
                      mileage_km: e.target.value ? Number(e.target.value) : 0,
                    },
                  })
                }
                type="number"
                value={formData.vehicle_details?.mileage_km || ""}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-gray-700 text-sm">
              Condition
            </label>
            <Select
              onValueChange={(value) =>
                setFormData({ ...formData, condition: value })
              }
              value={formData.condition || ""}
            >
              <option value="">Select condition</option>
              <option value="EXCELLENT">Excellent</option>
              <option value="GOOD">Good</option>
              <option value="FAIR">Fair</option>
              <option value="NEEDS_ATTENTION">Needs Attention</option>
            </Select>
          </div>
        </>
      )}

      {/* Location */}
      <div className="space-y-2">
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Location *
        </label>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Select
              disabled={countriesLoading}
              onValueChange={(iso2) => {
                const country = countries?.[iso2];
                const newLocationState = {
                  countryIso2: iso2,
                  countryName: country?.name || "",
                  cityName: "", // Reset city when country changes
                };
                setLocationState(newLocationState);

                // Update formData
                const newLocations = [...(formData.locations || [])];
                if (newLocations.length === 0) {
                  newLocations.push({
                    city: "",
                    country: country?.name || "",
                    listing_id: listing.id,
                    is_primary: true,
                  });
                } else {
                  newLocations[0] = {
                    ...newLocations[0],
                    city: "",
                    country: country?.name || "",
                    listing_id: listing.id,
                  };
                }
                setFormData({ ...formData, locations: newLocations });
              }}
              value={locationState.countryIso2}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={
                    countriesLoading ? "Loading countries..." : "Select country"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {countries &&
                  Object.values(countries)
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((country) => (
                      <SelectItem key={country.iso2} value={country.iso2}>
                        {country.flag} {country.name}
                      </SelectItem>
                    ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Select
              disabled={!locationState.countryIso2 || citiesLoading}
              onValueChange={(cityName) => {
                const selectedCity = cities?.find((c) => c.city === cityName);

                setLocationState({
                  ...locationState,
                  cityName,
                });

                // Update formData
                const newLocations = [...(formData.locations || [])];
                if (newLocations.length === 0) {
                  newLocations.push({
                    city: cityName,
                    country: locationState.countryName,
                    listing_id: listing.id,
                    is_primary: true,
                    latitude: selectedCity?.lat,
                    longitude: selectedCity?.lng,
                  });
                } else {
                  newLocations[0] = {
                    ...newLocations[0],
                    city: cityName,
                    country: locationState.countryName,
                    listing_id: listing.id,
                    latitude: selectedCity?.lat,
                    longitude: selectedCity?.lng,
                  };
                }
                setFormData({ ...formData, locations: newLocations });
              }}
              value={locationState.cityName}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={
                    citiesLoading
                      ? "Loading cities..."
                      : locationState.countryIso2
                        ? "Select city"
                        : "Select country first"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {cities && cities.length > 0
                  ? cities
                      .sort((a, b) => a.city.localeCompare(b.city))
                      .map((city) => (
                        <SelectItem key={city.city} value={city.city}>
                          {city.city}
                        </SelectItem>
                      ))
                  : null}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Price */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2">
          <label className="mb-1 block font-medium text-gray-700 text-sm">
            Price *
          </label>
          <Input
            min="0"
            onChange={(e) =>
              setFormData({
                ...formData,
                sale: {
                  ...formData.sale,
                  price: Number(e.target.value) || 0,
                  currency: formData.sale?.currency || "EUR",
                },
              })
            }
            required
            step="0.01"
            type="number"
            value={formData.sale?.price || 0}
          />
        </div>
        <div>
          <label className="mb-1 block font-medium text-gray-700 text-sm">
            Currency
          </label>
          <Select
            onValueChange={(value) =>
              setFormData({
                ...formData,
                sale: {
                  ...formData.sale,
                  currency: value || "EUR",
                  price: formData.sale?.price || 0,
                },
              })
            }
            value={formData.sale?.currency || "EUR"}
          >
            <option value="EUR">EUR</option>
            <option value="USD">USD</option>
            <option value="CZK">CZK</option>
            <option value="GBP">GBP</option>
            <option value="AUD">AUD</option>
          </Select>
        </div>
      </div>

      {updateListingMutation.error && (
        <ErrorMessage
          message={
            updateListingMutation.error instanceof Error
              ? updateListingMutation.error.message
              : "Failed to update listing"
          }
        />
      )}

      <div className="flex gap-3">
        <button
          className="flex-1 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={updateListingMutation.isPending}
          type="submit"
        >
          {updateListingMutation.isPending ? "Saving..." : "Save Changes"}
        </button>
        <button
          className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-50"
          onClick={handleCancel}
          type="button"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
