import { createLazyFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useAuth } from '../../contexts/auth/auth-context'
import { createListing } from '../../services/listings/listings-service'
import type { CreateListingData } from '../../types/listings'
import { LISTING_CATEGORIES, LISTING_CONDITION } from '../../types/listings'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Textarea } from '../../components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select'
import { ArrowLeft } from 'lucide-react'
import { Checkbox } from '../../components/ui/checkbox'

function CreateListingPage() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState<CreateListingData>({
    title: '',
    description: '',
    category: 'other',
    condition: 'good',
    photos: [],
    status: 'owned',
  })

  const [saleData, setSaleData] = useState({
    forSale: false,
    price: 0,
    currency: 'CZK',
  })

  const [vehicleData, setVehicleData] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear(),
    mileage_km: 0,
    vin: '',
    inspection_valid_until: '',
    inspection_notes: '',
    equipment: [] as string[],
  })

  const [locationData, setLocationData] = useState({
    country: '',
    city: '',
    latitude: null as number | null,
    longitude: null as number | null,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!currentUser) {
      setError('You must be logged in to create a listing')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data: CreateListingData = {
        ...formData,
        status: saleData.forSale ? 'for_sale' : 'owned',
      }

      // Add vehicle details if category is vehicle
      if (formData.category === 'vehicle') {
        data.vehicle_details = {
          make: vehicleData.make,
          model: vehicleData.model,
          year: vehicleData.year,
          mileage_km: vehicleData.mileage_km || undefined,
          vin: vehicleData.vin || undefined,
          inspection_valid_until: vehicleData.inspection_valid_until || undefined,
          inspection_notes: vehicleData.inspection_notes || undefined,
          equipment: vehicleData.equipment.length > 0 ? vehicleData.equipment : undefined,
        }
      }

      // Add sale info if for sale
      if (saleData.forSale) {
        data.sale = {
          price: saleData.price,
          currency: saleData.currency,
          status: 'active',
        }
      }

      // Add location if provided
      if (locationData.city || locationData.country) {
        data.locations = [
          {
            country: locationData.country || undefined,
            city: locationData.city || undefined,
            latitude: locationData.latitude || undefined,
            longitude: locationData.longitude || undefined,
            is_primary: true,
          },
        ]
      }

      const newListing = await createListing(data, currentUser.id)

      // Navigate to the new listing
      navigate({
        to: '/me/listings/$id',
        params: { id: newListing.id },
      })
    } catch (err) {
      console.error('Error creating listing:', err)
      setError(err instanceof Error ? err.message : 'Failed to create listing')
    } finally {
      setLoading(false)
    }
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="mx-auto max-w-3xl px-4">
          <p className="text-center text-gray-500">
            Please log in to create a listing
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => navigate({ to: '/me/listings' })}
          className="mb-4 flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Listings
        </Button>

        {/* Form */}
        <div className="bg-white rounded-lg shadow p-6">
          <h1 className="font-bold text-2xl text-gray-900 mb-6">
            Create New Listing
          </h1>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-800">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <h2 className="font-semibold text-lg">Basic Information</h2>

              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  required
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="e.g. Toyota Camry 2015"
                />
              </div>

              <div>
                <Label htmlFor="category">Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) =>
                    setFormData({ ...formData, category: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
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

              <div>
                <Label htmlFor="condition">Condition</Label>
                <Select
                  value={formData.condition || ''}
                  onValueChange={(value) =>
                    setFormData({ ...formData, condition: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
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

              <div>
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  required
                  rows={5}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Describe your item in detail..."
                />
              </div>
            </div>

            {/* Vehicle Details */}
            {formData.category === 'vehicle' && (
              <div className="space-y-4 pt-6 border-t">
                <h2 className="font-semibold text-lg">Vehicle Details</h2>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="make">Make *</Label>
                    <Input
                      id="make"
                      required
                      value={vehicleData.make}
                      onChange={(e) =>
                        setVehicleData({ ...vehicleData, make: e.target.value })
                      }
                      placeholder="e.g. Toyota"
                    />
                  </div>
                  <div>
                    <Label htmlFor="model">Model *</Label>
                    <Input
                      id="model"
                      required
                      value={vehicleData.model}
                      onChange={(e) =>
                        setVehicleData({ ...vehicleData, model: e.target.value })
                      }
                      placeholder="e.g. Camry"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="year">Year *</Label>
                    <Input
                      id="year"
                      type="number"
                      required
                      value={vehicleData.year}
                      onChange={(e) =>
                        setVehicleData({
                          ...vehicleData,
                          year: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="mileage">Mileage (km)</Label>
                    <Input
                      id="mileage"
                      type="number"
                      value={vehicleData.mileage_km}
                      onChange={(e) =>
                        setVehicleData({
                          ...vehicleData,
                          mileage_km: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="vin">VIN</Label>
                  <Input
                    id="vin"
                    value={vehicleData.vin}
                    onChange={(e) =>
                      setVehicleData({ ...vehicleData, vin: e.target.value })
                    }
                    maxLength={17}
                  />
                </div>

                <div>
                  <Label htmlFor="inspection">Inspection Valid Until</Label>
                  <Input
                    id="inspection"
                    type="date"
                    value={vehicleData.inspection_valid_until}
                    onChange={(e) =>
                      setVehicleData({
                        ...vehicleData,
                        inspection_valid_until: e.target.value,
                      })
                    }
                  />
                </div>

                <div>
                  <Label htmlFor="inspection_notes">Inspection Notes</Label>
                  <Textarea
                    id="inspection_notes"
                    rows={3}
                    value={vehicleData.inspection_notes}
                    onChange={(e) =>
                      setVehicleData({
                        ...vehicleData,
                        inspection_notes: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            )}

            {/* Location */}
            <div className="space-y-4 pt-6 border-t">
              <h2 className="font-semibold text-lg">Location</h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={locationData.city}
                    onChange={(e) =>
                      setLocationData({ ...locationData, city: e.target.value })
                    }
                    placeholder="e.g. Prague"
                  />
                </div>
                <div>
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    value={locationData.country}
                    onChange={(e) =>
                      setLocationData({ ...locationData, country: e.target.value })
                    }
                    placeholder="e.g. Czech Republic"
                  />
                </div>
              </div>
            </div>

            {/* Sale Settings */}
            <div className="space-y-4 pt-6 border-t">
              <h2 className="font-semibold text-lg">Sale Settings</h2>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="forSale"
                  checked={saleData.forSale}
                  onCheckedChange={(checked) =>
                    setSaleData({ ...saleData, forSale: checked as boolean })
                  }
                />
                <Label htmlFor="forSale" className="font-normal">
                  List this item for sale in the marketplace
                </Label>
              </div>

              {saleData.forSale && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="price">Price *</Label>
                    <Input
                      id="price"
                      type="number"
                      required
                      value={saleData.price}
                      onChange={(e) =>
                        setSaleData({ ...saleData, price: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="currency">Currency</Label>
                    <Select
                      value={saleData.currency}
                      onValueChange={(value) =>
                        setSaleData({ ...saleData, currency: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CZK">CZK</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </div>

            {/* Submit */}
            <div className="flex gap-3 pt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate({ to: '/me/listings' })}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Create Listing'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export const Route = createLazyFileRoute('/me/listings/create')({
  component: CreateListingPage,
})
