import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import type { ListingWithDetails, UpdateListingData } from "../../../types/listings";
import { ListingStatus, LISTING_CATEGORIES, LISTING_STATUS } from "../../../types/listings";
import { updateListing } from "../../../services/listings/listings-service";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../ui/select";
import { ErrorMessage } from "../../common/error-message";
import { useTranslation } from "react-i18next";
import { useCountries, useCitiesByCountry } from "../../../hooks/use-location-data";
import { getCountryByName } from "../../../assets/location-data";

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
        mutationFn: async (data: UpdateListingData) => {
            return updateListing(listing.id, data);
        },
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
        vehicle_details: listing.vehicle_details ? {
            make: listing.vehicle_details.make,
            model: listing.vehicle_details.model,
            year: listing.vehicle_details.year,
            mileage_km: listing.vehicle_details.mileage_km,
        } : undefined,
        sale: listing.sale ? {
            price: listing.sale.price,
            currency: listing.sale.currency,
        } : undefined,
        locations: listing.locations || [],
    });

    // Location state for country/city selection
    const primaryLocation = listing.locations?.[0] || listing.primary_location;
    const [locationState, setLocationState] = useState({
        countryIso2: '',
        cityName: '',
        countryName: '',
    });

    // Load location data
    const { countries, loading: countriesLoading } = useCountries();
    const { cities, loading: citiesLoading } = useCitiesByCountry(locationState.countryIso2 || null);

    useEffect(() => {
        setFormData({
            title: listing.title,
            description: listing.description,
            category: listing.category,
            status: listing.status || undefined,
            vehicle_details: listing.vehicle_details ? {
                make: listing.vehicle_details.make,
                model: listing.vehicle_details.model,
                year: listing.vehicle_details.year,
                mileage_km: listing.vehicle_details.mileage_km,
            } : undefined,
            sale: listing.sale ? {
                price: listing.sale.price,
                currency: listing.sale.currency,
            } : undefined,
            locations: listing.locations || [],
        });

        // Update location state
        const primaryLocation = listing.locations?.[0] || listing.primary_location;
        if (primaryLocation) {
            // Load country asynchronously
            getCountryByName(primaryLocation.country || '').then((countryEntry) => {
                const countryIso2 = countryEntry?.iso2 || '';
                const cityName = primaryLocation.city || '';
                setLocationState({
                    countryIso2,
                    cityName,
                    countryName: primaryLocation.country || '',
                });
            });
        } else {
            setLocationState({
                countryIso2: '',
                cityName: '',
                countryName: '',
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
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Status */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                </label>
                <Select
                    value={formData.status || "ACTIVE"}
                    onValueChange={(value) =>
                        setFormData({ ...formData, status: value as ListingStatus })
                    }
                >
                    <option value={LISTING_STATUS.FOR_SALE}>{t('listings.status.for_sale')}</option>
                    <option value={LISTING_STATUS.PENDING_TRANSFER}>{t('listings.status.pending_transfer')}</option>
                    <option value={LISTING_STATUS.SOLD}>{t('listings.status.sold')}</option>
                    <option value={LISTING_STATUS.DELETED}>{t('listings.status.cancelled')}</option>
                </Select>
            </div>

            {/* Title */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                </label>
                <Input
                    type="text"
                    value={formData.title || ""}
                    onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                    }
                    required
                />
            </div>

            {/* Description */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description *
                </label>
                <Textarea
                    value={formData.description || ""}
                    onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                    }
                    rows={4}
                    required
                />
            </div>

            {/* Vehicle-specific fields */}
            {isVehicle && (
                <>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Make
                            </label>
                            <Input
                                type="text"
                                value={formData.vehicle_details?.make || ""}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        vehicle_details: {
                                            ...formData.vehicle_details,
                                            make: e.target.value || "",
                                            model: formData.vehicle_details?.model || "",
                                            year: formData.vehicle_details?.year || 0,
                                            mileage_km: formData.vehicle_details?.mileage_km || 0
                                        }
                                    })
                                }
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Model
                            </label>
                            <Input
                                type="text"
                                value={formData.vehicle_details?.model || ""}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        vehicle_details: {
                                            ...formData.vehicle_details,
                                            make: formData.vehicle_details?.make || "",
                                            model: e.target.value || "",
                                            year: formData.vehicle_details?.year || 0,
                                            mileage_km: formData.vehicle_details?.mileage_km || 0
                                        }
                                    })
                                }
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Year
                            </label>
                            <Input
                                type="number"
                                value={formData.vehicle_details?.year || ""}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        vehicle_details: {
                                            ...formData.vehicle_details,
                                            make: formData.vehicle_details?.make || "",
                                            model: formData.vehicle_details?.model || "",
                                            year: e.target.value ? Number(e.target.value) : 0,
                                            mileage_km: formData.vehicle_details?.mileage_km || 0
                                        },
                                    })
                                }
                                min="1900"
                                max="2100"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Mileage (km)
                            </label>
                            <Input
                                type="number"
                                value={formData.vehicle_details?.mileage_km || ""}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        vehicle_details: {
                                            ...formData.vehicle_details,
                                            make: formData.vehicle_details?.make || "",
                                            model: formData.vehicle_details?.model || "",
                                            year: formData.vehicle_details?.year || 0,
                                            mileage_km: e.target.value ? Number(e.target.value) : 0
                                        },
                                    })
                                }
                                min="0"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Condition
                        </label>
                        <Select
                            value={formData.condition || ""}
                            onValueChange={(value) =>
                                setFormData({ ...formData, condition: value })
                            }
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
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location *
                </label>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <Select
                            value={locationState.countryIso2}
                            onValueChange={(iso2) => {
                                const country = countries?.[iso2];
                                const newLocationState = {
                                    countryIso2: iso2,
                                    countryName: country?.name || '',
                                    cityName: '', // Reset city when country changes
                                };
                                setLocationState(newLocationState);
                                
                                // Update formData
                                const newLocations = [...(formData.locations || [])];
                                if (newLocations.length === 0) {
                                    newLocations.push({
                                        city: '',
                                        country: country?.name || '',
                                        listing_id: listing.id,
                                        is_primary: true,
                                    });
                                } else {
                                    newLocations[0] = {
                                        ...newLocations[0],
                                        city: '',
                                        country: country?.name || '',
                                        listing_id: listing.id,
                                    };
                                }
                                setFormData({ ...formData, locations: newLocations });
                            }}
                            disabled={countriesLoading}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder={countriesLoading ? "Loading countries..." : "Select country"} />
                            </SelectTrigger>
                            <SelectContent>
                                {countries && Object.values(countries)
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
                            value={locationState.cityName}
                            onValueChange={(cityName) => {
                                const selectedCity = cities?.find((c) => c.city === cityName);
                                
                                setLocationState({
                                    ...locationState,
                                    cityName: cityName,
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
                            disabled={!locationState.countryIso2 || citiesLoading}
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
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Price *
                    </label>
                    <Input
                        type="number"
                        value={formData.sale?.price || 0}
                        onChange={(e) =>
                            setFormData({
                                ...formData,
                                sale: {
                                    ...formData.sale,
                                    price: Number(e.target.value) || 0,
                                    currency: formData.sale?.currency || "EUR"
                                },
                            })
                        }
                        min="0"
                        step="0.01"
                        required
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Currency
                    </label>
                    <Select
                        value={formData.sale?.currency || "EUR"}
                        onValueChange={(value) =>
                            setFormData({
                                ...formData,
                                sale: {
                                    ...formData.sale,
                                    currency: value || "EUR",
                                    price: formData.sale?.price || 0
                                }
                            })
                        }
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
                    type="submit"
                    disabled={updateListingMutation.isPending}
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {updateListingMutation.isPending ? "Saving..." : "Save Changes"}
                </button>
                <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
}

