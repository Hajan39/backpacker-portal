import { useState } from 'react'
import type { ListingFilters } from '../../types/listings'
import { LISTING_CATEGORIES, LISTING_CONDITION } from '../../types/listings'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '../ui/select'
import { X } from 'lucide-react'

interface ListingFiltersComponentProps {
    filters: ListingFilters
    onFiltersChange: (filters: ListingFilters) => void
}

export function ListingFiltersComponent({
    filters,
    onFiltersChange,
}: ListingFiltersComponentProps) {
    const [localFilters, setLocalFilters] = useState<ListingFilters>(filters)

    const handleFilterChange = (key: keyof ListingFilters, value: unknown) => {
        const newFilters = { ...localFilters, [key]: value }
        setLocalFilters(newFilters)
    }

    const applyFilters = () => {
        onFiltersChange(localFilters)
    }

    const clearFilters = () => {
        const emptyFilters: ListingFilters = {}
        setLocalFilters(emptyFilters)
        onFiltersChange(emptyFilters)
    }

    const hasActiveFilters = Object.keys(localFilters).length > 0

    return (
        <div className="bg-white rounded-lg shadow p-4 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">Filters</h3>
                {hasActiveFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearFilters}
                        className="text-sm text-gray-500"
                    >
                        <X className="h-4 w-4 mr-1" />
                        Clear
                    </Button>
                )}
            </div>

            {/* Search */}
            <div>
                <Label htmlFor="search">Search</Label>
                <Input
                    id="search"
                    type="text"
                    placeholder="Search listings..."
                    value={localFilters.search || ''}
                    onChange={(e) => handleFilterChange('search', e.target.value)}
                    className="mt-1"
                />
            </div>

            {/* Category */}
            <div>
                <Label htmlFor="category">Category</Label>
                <Select
                    value={localFilters.category || undefined}
                    onValueChange={(value) => handleFilterChange('category', value || undefined)}
                >
                    <SelectTrigger className="mt-1">
                        <SelectValue placeholder="All categories" />
                    </SelectTrigger>
                    <SelectContent>
                        {Object.entries(LISTING_CATEGORIES).map(([key, value]) => (
                            <SelectItem key={key} value={value} className="capitalize">
                                {value.replace('_', ' ')}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Condition */}
            <div>
                <Label htmlFor="condition">Condition</Label>
                <Select
                    value={localFilters.condition || undefined}
                    onValueChange={(value) => handleFilterChange('condition', value || undefined)}
                >
                    <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Any condition" />
                    </SelectTrigger>
                    <SelectContent>
                        {Object.entries(LISTING_CONDITION).map(([key, value]) => (
                            <SelectItem key={key} value={value} className="capitalize">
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
                        type="number"
                        placeholder="Min"
                        value={localFilters.min_price || ''}
                        onChange={(e) =>
                            handleFilterChange(
                                'min_price',
                                e.target.value ? Number(e.target.value) : undefined,
                            )
                        }
                    />
                    <Input
                        type="number"
                        placeholder="Max"
                        value={localFilters.max_price || ''}
                        onChange={(e) =>
                            handleFilterChange(
                                'max_price',
                                e.target.value ? Number(e.target.value) : undefined,
                            )
                        }
                    />
                </div>
            </div>

            {/* Currency */}
            <div>
                <Label htmlFor="currency">Currency</Label>
                <Select
                    value={localFilters.currency || undefined}
                    onValueChange={(value) => handleFilterChange('currency', value || undefined)}
                >
                    <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Any currency" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="CZK">CZK</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Location */}
            <div>
                <Label htmlFor="location">Location</Label>
                <Input
                    id="location"
                    type="text"
                    placeholder="City or country..."
                    value={localFilters.location || ''}
                    onChange={(e) => handleFilterChange('location', e.target.value)}
                    className="mt-1"
                />
            </div>

            {/* Vehicle-specific filters (only show when category is vehicle) */}
            {localFilters.category === 'vehicle' && (
                <>
                    <div className="pt-4 border-t">
                        <h4 className="font-medium text-sm mb-3 text-gray-700">
                            Vehicle Filters
                        </h4>
                    </div>

                    {/* Make */}
                    <div>
                        <Label htmlFor="make">Make</Label>
                        <Input
                            id="make"
                            type="text"
                            placeholder="e.g. Toyota, Ford..."
                            value={localFilters.make || ''}
                            onChange={(e) => handleFilterChange('make', e.target.value)}
                            className="mt-1"
                        />
                    </div>

                    {/* Model */}
                    <div>
                        <Label htmlFor="model">Model</Label>
                        <Input
                            id="model"
                            type="text"
                            placeholder="e.g. Camry, F-150..."
                            value={localFilters.model || ''}
                            onChange={(e) => handleFilterChange('model', e.target.value)}
                            className="mt-1"
                        />
                    </div>

                    {/* Year Range */}
                    <div className="space-y-2">
                        <Label>Year Range</Label>
                        <div className="grid grid-cols-2 gap-2">
                            <Input
                                type="number"
                                placeholder="Min"
                                value={localFilters.min_year || ''}
                                onChange={(e) =>
                                    handleFilterChange(
                                        'min_year',
                                        e.target.value ? Number(e.target.value) : undefined,
                                    )
                                }
                            />
                            <Input
                                type="number"
                                placeholder="Max"
                                value={localFilters.max_year || ''}
                                onChange={(e) =>
                                    handleFilterChange(
                                        'max_year',
                                        e.target.value ? Number(e.target.value) : undefined,
                                    )
                                }
                            />
                        </div>
                    </div>

                    {/* Mileage Range */}
                    <div className="space-y-2">
                        <Label>Mileage (km)</Label>
                        <div className="grid grid-cols-2 gap-2">
                            <Input
                                type="number"
                                placeholder="Min"
                                value={localFilters.min_mileage || ''}
                                onChange={(e) =>
                                    handleFilterChange(
                                        'min_mileage',
                                        e.target.value ? Number(e.target.value) : undefined,
                                    )
                                }
                            />
                            <Input
                                type="number"
                                placeholder="Max"
                                value={localFilters.max_mileage || ''}
                                onChange={(e) =>
                                    handleFilterChange(
                                        'max_mileage',
                                        e.target.value ? Number(e.target.value) : undefined,
                                    )
                                }
                            />
                        </div>
                    </div>
                </>
            )}

            {/* Apply Button */}
            <Button onClick={applyFilters} className="w-full">
                Apply Filters
            </Button>
        </div>
    )
}
