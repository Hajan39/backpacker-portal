import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "../../../contexts/auth/auth-context";
import { createListing } from "../../../services/listings/listings-service";
import type { CreateListingData } from "../../../types/listings";
import { LISTING_CATEGORIES } from "../../../types/listings";
import { ErrorMessage } from "../../common/error-message";
import { Input } from "../../ui/input";
import { Select } from "../../ui/select";
import { Textarea } from "../../ui/textarea";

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
    <form className="space-y-6" onSubmit={handleSubmit}>
      {/* Listing Type */}
      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Type *
        </label>
        <Select
          onValueChange={(value) =>
            setFormData({
              ...formData,
              category: value as string,
            })
          }
          value={formData.category}
        >
          {Object.values(LISTING_CATEGORIES).map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
      </div>

      {/* Title */}
      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Title *
        </label>
        <Input
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="e.g., Camping Tent - Great Condition"
          required
          type="text"
          value={formData.title}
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
          placeholder="Describe your item in detail..."
          required
          rows={4}
          value={formData.description}
        />
      </div>

      {/* Vehicle-specific fields */}
      {formData.category === LISTING_CATEGORIES.VEHICLE && (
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
                placeholder="e.g., Ford"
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
                placeholder="e.g., Transit"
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
                placeholder="e.g., 2020"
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
                placeholder="e.g., 80000"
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
      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Location *
        </label>
        {formData.locations && formData.locations.length > 0 && (
          <div className="space-y-2">
            {formData.locations.map((location, index) => (
              <div className="grid grid-cols-2 gap-4" key={index}>
                <Input
                  onChange={(e) => {
                    const newLocations = [...(formData.locations || [])];
                    newLocations[index] = { ...location, city: e.target.value };
                    setFormData({ ...formData, locations: newLocations });
                  }}
                  placeholder="e.g., Prague"
                  required
                  type="text"
                  value={location.city || ""}
                />
                <div className="flex gap-2">
                  <Input
                    onChange={(e) => {
                      const newLocations = [...(formData.locations || [])];
                      newLocations[index] = {
                        ...location,
                        country: e.target.value,
                      };
                      setFormData({ ...formData, locations: newLocations });
                    }}
                    placeholder="e.g., Czech Republic"
                    required
                    type="text"
                    value={location.country || ""}
                  />
                  <button
                    className="rounded px-3 py-2 text-red-600 hover:bg-red-50"
                    onClick={() => {
                      const newLocations = (formData.locations || []).filter(
                        (_, i) => i !== index
                      );
                      setFormData({ ...formData, locations: newLocations });
                    }}
                    type="button"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <button
          className="mt-2 rounded border border-gray-300 px-4 py-2 hover:bg-gray-50"
          onClick={() =>
            setFormData({
              ...formData,
              locations: [
                ...(formData.locations || []),
                { city: "", country: "" },
              ],
            })
          }
          type="button"
        >
          Add Location
        </button>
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
            placeholder="e.g., 5000"
            required
            step="0.01"
            type="number"
            value={formData.sale?.price || 0}
          />
        </div>
        <div>
          <label className="mb-1 block font-medium text-gray-700 text-sm">
            Currency *
          </label>
          <Select
            onValueChange={(value) =>
              setFormData({
                ...formData,
                sale: {
                  ...formData.sale,
                  currency: (value as string) || "EUR",
                  price: formData.sale?.price || 0,
                },
              })
            }
            value={formData.sale?.currency || "EUR"}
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
          className="flex-1 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={createListingMutation.isPending}
          type="submit"
        >
          {createListingMutation.isPending ? "Creating..." : "Create Listing"}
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
