import { X } from "lucide-react";
import { useState } from "react";
import { getAllCurrencies, getPopularCurrencies } from "@/utils/currency";
import type { ListingFilters } from "../../types/listings";
import { LISTING_CATEGORIES, LISTING_CONDITION } from "../../types/listings";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

type ListingFiltersComponentProps = {
  filters: ListingFilters;
  onFiltersChange: (filters: ListingFilters) => void;
};

export function ListingFiltersComponent({
  filters,
  onFiltersChange,
}: ListingFiltersComponentProps) {
  const [localFilters, setLocalFilters] = useState<ListingFilters>(filters);

  const handleFilterChange = (key: keyof ListingFilters, value: unknown) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
  };

  const applyFilters = () => {
    onFiltersChange(localFilters);
  };

  const clearFilters = () => {
    const emptyFilters: ListingFilters = {};
    setLocalFilters(emptyFilters);
    onFiltersChange(emptyFilters);
  };

  const hasActiveFilters = Object.keys(localFilters).length > 0;

  return (
    <div className="space-y-4 rounded-lg bg-white p-4 shadow">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-lg">Filters</h3>
        {hasActiveFilters && (
          <Button
            className="text-gray-500 text-sm"
            onClick={clearFilters}
            size="sm"
            variant="ghost"
          >
            <X className="mr-1 h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {/* Search */}
      <div>
        <Label htmlFor="search">Search</Label>
        <Input
          className="mt-1"
          id="search"
          onChange={(e) => handleFilterChange("search", e.target.value)}
          placeholder="Search listings..."
          type="text"
          value={localFilters.search || ""}
        />
      </div>

      {/* Category */}
      <div>
        <Label htmlFor="category">Category</Label>
        <Select
          onValueChange={(value) =>
            handleFilterChange("category", value || undefined)
          }
          value={localFilters.category || undefined}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(LISTING_CATEGORIES).map(([key, value]) => (
              <SelectItem className="capitalize" key={key} value={value}>
                {value.replace("_", " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Condition */}
      <div>
        <Label htmlFor="condition">Condition</Label>
        <Select
          onValueChange={(value) =>
            handleFilterChange("condition", value || undefined)
          }
          value={localFilters.condition || undefined}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="Any condition" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(LISTING_CONDITION).map(([key, value]) => (
              <SelectItem className="capitalize" key={key} value={value}>
                {value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Price Range */}
      <div className="space-y-2">
        <Label>Price Range</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            onChange={(e) =>
              handleFilterChange(
                "min_price",
                e.target.value ? Number(e.target.value) : undefined
              )
            }
            placeholder="Min"
            type="number"
            value={localFilters.min_price || ""}
          />
          <Input
            onChange={(e) =>
              handleFilterChange(
                "max_price",
                e.target.value ? Number(e.target.value) : undefined
              )
            }
            placeholder="Max"
            type="number"
            value={localFilters.max_price || ""}
          />
        </div>
      </div>

      {/* Currency */}
      <div>
        <Label htmlFor="currency">Currency</Label>
        <Select
          onValueChange={(value) =>
            handleFilterChange("currency", value || undefined)
          }
          value={localFilters.currency || undefined}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="Any currency" />
          </SelectTrigger>
          <SelectContent className="max-h-80">
            <SelectGroup>
              <SelectLabel>Popular Currencies</SelectLabel>
              {getPopularCurrencies().map((code) => {
                const currency = getAllCurrencies().find(
                  (c) => c.code === code
                );
                return currency ? (
                  <SelectItem key={code} value={code}>
                    <span className="flex items-center gap-2">
                      <span className="font-medium">
                        {currency.symbol_native}
                      </span>
                      <span>{code}</span>
                    </span>
                  </SelectItem>
                ) : null;
              })}
            </SelectGroup>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>All Currencies</SelectLabel>
              {getAllCurrencies()
                .filter((c) => !getPopularCurrencies().includes(c.code))
                .map((currency) => (
                  <SelectItem key={currency.code} value={currency.code}>
                    <span className="flex items-center gap-2">
                      <span className="font-medium">
                        {currency.symbol_native}
                      </span>
                      <span>{currency.code}</span>
                    </span>
                  </SelectItem>
                ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {/* Location */}
      <div>
        <Label htmlFor="location">Location</Label>
        <Input
          className="mt-1"
          id="location"
          onChange={(e) => handleFilterChange("location", e.target.value)}
          placeholder="City or country..."
          type="text"
          value={localFilters.location || ""}
        />
      </div>

      {/* Vehicle-specific filters (only show when category is vehicle) */}
      {localFilters.category === "vehicle" && (
        <>
          <div className="border-t pt-4">
            <h4 className="mb-3 font-medium text-gray-700 text-sm">
              Vehicle Filters
            </h4>
          </div>

          {/* Make */}
          <div>
            <Label htmlFor="make">Make</Label>
            <Input
              className="mt-1"
              id="make"
              onChange={(e) => handleFilterChange("make", e.target.value)}
              placeholder="e.g. Toyota, Ford..."
              type="text"
              value={localFilters.make || ""}
            />
          </div>

          {/* Model */}
          <div>
            <Label htmlFor="model">Model</Label>
            <Input
              className="mt-1"
              id="model"
              onChange={(e) => handleFilterChange("model", e.target.value)}
              placeholder="e.g. Camry, F-150..."
              type="text"
              value={localFilters.model || ""}
            />
          </div>

          {/* Year Range */}
          <div className="space-y-2">
            <Label>Year Range</Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                onChange={(e) =>
                  handleFilterChange(
                    "min_year",
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Min"
                type="number"
                value={localFilters.min_year || ""}
              />
              <Input
                onChange={(e) =>
                  handleFilterChange(
                    "max_year",
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Max"
                type="number"
                value={localFilters.max_year || ""}
              />
            </div>
          </div>

          {/* Mileage Range */}
          <div className="space-y-2">
            <Label>Mileage (km)</Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                onChange={(e) =>
                  handleFilterChange(
                    "min_mileage",
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Min"
                type="number"
                value={localFilters.min_mileage || ""}
              />
              <Input
                onChange={(e) =>
                  handleFilterChange(
                    "max_mileage",
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Max"
                type="number"
                value={localFilters.max_mileage || ""}
              />
            </div>
          </div>
        </>
      )}

      {/* Apply Button */}
      <Button className="w-full" onClick={applyFilters}>
        Apply Filters
      </Button>
    </div>
  );
}
