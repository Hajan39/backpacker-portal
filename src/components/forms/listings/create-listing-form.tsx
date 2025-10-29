import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import type { CreateListingData } from "../../../types/listings";
import { LISTING_CATEGORIES } from "../../../types/listings";
import { createListing } from "../../../services/listings/listings-service";
import { useAuth } from "../../../contexts/auth/auth-context";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import { Select } from "../../ui/select";
import { ErrorMessage } from "../../common/error-message";

interface CreateListingFormProps {
    onSuccess?: () => void;
    onCancel?: () => void;
}

export function CreateListingForm({
    onSuccess,
    onCancel,
}: CreateListingFormProps) {
    const navigate = useNavigate();
    const { currentUser } = useAuth();

    // TanStack Query mutation
    const createListingMutation = useMutation({
        mutationFn: async (data: CreateListingData) => {
            if (!currentUser) {
                throw new Error("You must be logged in to create a listing");
            }
            return createListing(data, currentUser.id);
        },
        onSuccess: () => {
            onSuccess?.();
            navigate({ to: "/marketplace/listings" });
        },
        onError: (error) => {
            console.error("Error creating listing:", error);
        },
    });

    const [formData, setFormData] = useState<CreateListingData>({
        title: "",
        description: "",
        category: "",
        condition: "",
        photos: [],
        status: "ACTIVE",
        vehicle_details: {
            make: "",
            model: "",
            year: 0,
            mileage_km: 0,
        },
        sale: {
            price: 0,
            currency: "EUR",
        },
        locations: [],
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            createListingMutation.reset();
            return;
        }

        createListingMutation.mutate(formData);
    };

    const handleCancel = () => {
        if (onCancel) {
            onCancel();
        } else {
            navigate({ to: "/marketplace/listings" });
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Listing Type */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type *
                </label>
                <Select
                    value={formData.category}
                    onValueChange={(value) =>
                        setFormData({
                            ...formData,
                            category: value as string,
                        })
                    }
                >
                    {Object.values(LISTING_CATEGORIES).map((category) => (
                        <option key={category} value={category}>{category}</option>
                    ))}
                </Select>
            </div>

            {/* Title */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                </label>
                <Input
                    type="text"
                    value={formData.title}
                    onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                    }
                    placeholder="e.g., Camping Tent - Great Condition"
                    required
                />
            </div>

            {/* Description */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description *
                </label>
                <Textarea
                    value={formData.description}
                    onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Describe your item in detail..."
                    rows={4}
                    required
                />
            </div>

            {/* Vehicle-specific fields */}
            {formData.category === LISTING_CATEGORIES.VEHICLE && (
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
                                placeholder="e.g., Ford"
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
                                placeholder="e.g., Transit"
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
                                placeholder="e.g., 2020"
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
                                placeholder="e.g., 80000"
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
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location *
                </label>
                {formData.locations && formData.locations.length > 0 && (
                    <div className="space-y-2">
                        {formData.locations.map((location, index) => (
                            <div key={index} className="grid grid-cols-2 gap-4">
                                <Input
                                    type="text"
                                    value={location.city || ""}
                                    onChange={(e) => {
                                        const newLocations = [...(formData.locations || [])];
                                        newLocations[index] = { ...location, city: e.target.value };
                                        setFormData({ ...formData, locations: newLocations });
                                    }}
                                    placeholder="e.g., Prague"
                                    required
                                />
                                <div className="flex gap-2">
                                    <Input
                                        type="text"
                                        value={location.country || ""}
                                        onChange={(e) => {
                                            const newLocations = [...(formData.locations || [])];
                                            newLocations[index] = { ...location, country: e.target.value };
                                            setFormData({ ...formData, locations: newLocations });
                                        }}
                                        placeholder="e.g., Czech Republic"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newLocations = (formData.locations || []).filter((_, i) => i !== index);
                                            setFormData({ ...formData, locations: newLocations });
                                        }}
                                        className="px-3 py-2 text-red-600 hover:bg-red-50 rounded"
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                <button
                    type="button"
                    onClick={() => setFormData({ ...formData, locations: [...(formData.locations || []), { city: "", country: "" }] })}
                    className="mt-2 px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                    Add Location
                </button>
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
                        placeholder="e.g., 5000"
                        min="0"
                        step="0.01"
                        required
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Currency *
                    </label>
                    <Select
                        value={formData.sale?.currency || "EUR"}
                        onValueChange={(value) =>
                            setFormData({
                                ...formData,
                                sale: {
                                    ...formData.sale,
                                    currency: value as string || "EUR",
                                    price: formData.sale?.price || 0
                                }
                            })
                        }
                    >
                        <option value="EUR">EUR (€)</option>
                        <option value="USD">USD ($)</option>
                        <option value="CZK">CZK (Kč)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="AUD">AUD (A$)</option>
                    </Select>
                </div>
            </div>

            {createListingMutation.error && (
                <ErrorMessage
                    message={
                        createListingMutation.error instanceof Error
                            ? createListingMutation.error.message
                            : "Failed to create listing"
                    }
                />
            )}

            <div className="flex gap-3">
                <button
                    type="submit"
                    disabled={createListingMutation.isPending}
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {createListingMutation.isPending ? "Creating..." : "Create Listing"}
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

