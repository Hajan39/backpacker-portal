import { useState, useEffect } from 'react';
import type { CreateListingData, ListingWithDetails } from '@/types/listings';
import { LISTING_CATEGORIES, LISTING_CONDITION } from '@/types/listings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, X, Image as ImageIcon, Package, MapPin, DollarSign, Car } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { useCountries, useCitiesByCountry } from '@/hooks/use-location-data';
import { useAppForm } from '@/components/forms/form-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Location item component to avoid hooks in loop
const LocationItem: React.FC<{
  location: {
    countryIso2: string;
    cityName: string;
    countryName: string;
    latitude: number | null;
    longitude: number | null;
  };
  index: number;
  countries: Record<string, { name: string; iso2: string; flag: string }> | null;
  countriesLoading: boolean;
  onUpdate: (location: {
    countryIso2: string;
    cityName: string;
    countryName: string;
    latitude: number | null;
    longitude: number | null;
  }) => void;
  onRemove: () => void;
  canRemove: boolean;
}> = ({ location, index, countries, countriesLoading, onUpdate, onRemove, canRemove }) => {
  const { cities, loading: citiesLoading } = useCitiesByCountry(location.countryIso2 || null);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">
            Location {index + 1} {index === 0 && <span className="text-muted-foreground font-normal">(Primary)</span>}
          </CardTitle>
          {canRemove && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRemove}
              className="h-8 w-8 p-0 text-destructive hover:text-destructive"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor={`country-${index}`}>Country</Label>
            <Select
              value={location.countryIso2}
              onValueChange={(iso2) => {
                const country = countries?.[iso2];
                onUpdate({
                  countryIso2: iso2,
                  countryName: country?.name || '',
                  cityName: '', // Reset city when country changes
                  latitude: null,
                  longitude: null,
                });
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
            <Label htmlFor={`city-${index}`}>City</Label>
            <Select
              value={location.cityName}
              onValueChange={(cityName) => {
                const selectedCity = cities?.find((c) => c.city === cityName);
                onUpdate({
                  ...location,
                  cityName: cityName,
                  latitude: selectedCity?.lat || null,
                  longitude: selectedCity?.lng || null,
                });
              }}
              disabled={!location.countryIso2 || citiesLoading}
            >
              <SelectTrigger className="w-full">
                <SelectValue 
                  placeholder={
                    citiesLoading 
                      ? "Loading cities..." 
                      : location.countryIso2 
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
      </CardContent>
    </Card>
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
export function listingToFormData(listing: ListingWithDetails): Partial<FormData> {
  const primaryLocation = listing.primary_location || listing.locations?.[0];
  
  return {
    title: listing.title,
    description: listing.description,
    category: listing.category,
    condition: listing.condition || null,
    photos: listing.photos || [],
    forSale: listing.status === 'for_sale',
    price: listing.sale?.price || 0,
    currency: listing.sale?.currency || 'CZK',
    isTop: listing.sale?.is_top || false,
    vehicleDetails: listing.vehicle_details ? {
      make: listing.vehicle_details.make,
      model: listing.vehicle_details.model,
      year: listing.vehicle_details.year,
      mileage_km: listing.vehicle_details.mileage_km || 0,
      vin: listing.vehicle_details.vin || '',
      inspection_valid_until: listing.vehicle_details.inspection_valid_until || '',
      inspection_notes: listing.vehicle_details.inspection_notes || '',
      equipment: listing.vehicle_details.equipment || [],
    } : {
      make: '',
      model: '',
      year: new Date().getFullYear(),
      mileage_km: 0,
      vin: '',
      inspection_valid_until: '',
      inspection_notes: '',
      equipment: [],
    },
    locations: listing.locations && listing.locations.length > 0
      ? listing.locations.map((loc) => ({
          countryIso2: '', // Will be populated from country name
          cityName: loc.city || '',
          countryName: loc.country || '',
          latitude: loc.latitude || null,
          longitude: loc.longitude || null,
        }))
      : primaryLocation
        ? [{
            countryIso2: '', // Will be populated from country name
            cityName: primaryLocation.city || '',
            countryName: primaryLocation.country || '',
            latitude: primaryLocation.latitude || null,
            longitude: primaryLocation.longitude || null,
          }]
        : [{
            countryIso2: '',
            cityName: '',
            countryName: '',
            latitude: null,
            longitude: null,
          }],
  };
}

export function ListingForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel = 'Create Listing',
  cancelLabel = 'Cancel',
}: ListingFormProps) {
  const { countries, loading: countriesLoading } = useCountries();

  const defaultFormData: FormData = {
    title: '',
    description: '',
    category: 'other',
    condition: 'good',
    photos: [],
    forSale: false,
    price: 0,
    currency: 'CZK',
    isTop: false,
    vehicleDetails: {
      make: '',
      model: '',
      year: new Date().getFullYear(),
      mileage_km: 0,
      vin: '',
      inspection_valid_until: '',
      inspection_notes: '',
      equipment: [],
    },
    locations: [
      {
        countryIso2: '',
        cityName: '',
        countryName: '',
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
      const data: CreateListingData = {
        title: value.title,
        description: value.description,
        category: value.category,
        condition: value.condition || null,
        photos: value.photos.length > 0 ? value.photos : null,
        status: value.forSale ? 'for_sale' : 'owned',
      };

      // Add vehicle details if category is vehicle
      if (value.category === 'vehicle') {
        data.vehicle_details = {
          make: value.vehicleDetails.make,
          model: value.vehicleDetails.model,
          year: value.vehicleDetails.year,
          mileage_km: value.vehicleDetails.mileage_km || undefined,
          vin: value.vehicleDetails.vin || undefined,
          inspection_valid_until: value.vehicleDetails.inspection_valid_until || undefined,
          inspection_notes: value.vehicleDetails.inspection_notes || undefined,
          equipment: value.vehicleDetails.equipment.length > 0 ? value.vehicleDetails.equipment : undefined,
        };
      }

      // Add sale info if for sale
      if (value.forSale) {
        data.sale = {
          price: value.price,
          currency: value.currency,
          status: 'active',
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

  const [equipmentInput, setEquipmentInput] = useState('');
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);

  // Load country ISO2 for locations if we have country names but not ISO2
  // This is needed when editing existing listings
  useEffect(() => {
    const loadCountryIso2 = async () => {
      const locations = form.state.values.locations;
      const needsUpdate = locations.some((loc) => loc.countryName && !loc.countryIso2);
      
      if (needsUpdate) {
        const { getCountryByName } = await import('@/assets/location-data');
        const updatedLocations = await Promise.all(
          locations.map(async (loc) => {
            if (loc.countryName && !loc.countryIso2) {
              const country = await getCountryByName(loc.countryName);
              return {
                ...loc,
                countryIso2: country?.iso2 || '',
              };
            }
            return loc;
          })
        );
        form.setFieldValue('locations', updatedLocations);
      }
    };
    
    if (initialValues?.locations) {
      loadCountryIso2();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialValues?.locations]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      className="space-y-6"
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
                    value={field.state.value}
                    onValueChange={(value) => field.handleChange(value)}
                  >
                    <SelectTrigger className="w-full">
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
              )}
            </form.AppField>

            <form.AppField name="condition">
              {(field) => (
                <div className="space-y-2">
                  <Label>Condition</Label>
                  <Select
                    value={field.state.value || ''}
                    onValueChange={(value) => field.handleChange(value)}
                  >
                    <SelectTrigger className="w-full">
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
                <div className="flex items-center gap-4">
                  <Input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      setPhotoFiles(files);
                      // TODO: Upload files and get URLs
                      const fileNames = files.map((f) => f.name);
                      field.handleChange(fileNames);
                    }}
                    className="cursor-pointer"
                  />
                  {photoFiles.length > 0 && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <ImageIcon className="h-4 w-4" />
                      <span>{photoFiles.length} photo(s) selected</span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  You can upload multiple photos. Files will be uploaded when you submit the form.
                </p>
              </div>
            )}
          </form.AppField>
        </CardContent>
      </Card>

      {/* Vehicle Details */}
      <form.AppField name="category">
        {(categoryField) => (
          categoryField.state.value === 'vehicle' && (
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
                          type="number"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(Number(e.target.value))}
                          required
                        />
                      </div>
                    )}
                  </form.AppField>

                  <form.AppField name="vehicleDetails.mileage_km">
                    {(field) => (
                      <div className="space-y-2">
                        <Label>Mileage (km)</Label>
                        <Input
                          type="number"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(Number(e.target.value))}
                        />
                      </div>
                    )}
                  </form.AppField>
                </div>

                <form.AppField name="vehicleDetails.vin">
                  {(field) => (
                    <field.TextField
                      label="VIN"
                      name="vehicleDetails.vin"
                      maxLength={17}
                    />
                  )}
                </form.AppField>

                <form.AppField name="vehicleDetails.inspection_valid_until">
                  {(field) => (
                    <div className="space-y-2">
                      <Label>Inspection Valid Until</Label>
                      <Input
                        type="date"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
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
                            value={equipmentInput}
                            onChange={(e) => setEquipmentInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && equipmentInput.trim()) {
                                e.preventDefault();
                                const current = field.state.value || [];
                                if (!current.includes(equipmentInput.trim())) {
                                  field.handleChange([...current, equipmentInput.trim()]);
                                }
                                setEquipmentInput('');
                              }
                            }}
                            placeholder="e.g. GPS, Roof Rack, etc. (Press Enter to add)"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              if (equipmentInput.trim()) {
                                const current = field.state.value || [];
                                if (!current.includes(equipmentInput.trim())) {
                                  field.handleChange([...current, equipmentInput.trim()]);
                                }
                                setEquipmentInput('');
                              }
                            }}
                          >
                            Add
                          </Button>
                        </div>
                        {field.state.value && field.state.value.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {field.state.value.map((item, index) => (
                              <div
                                key={index}
                                className="flex items-center gap-1 bg-muted px-2 py-1 rounded-md text-sm"
                              >
                                <span>{item}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const current = field.state.value || [];
                                    field.handleChange(current.filter((_, i) => i !== index));
                                  }}
                                  className="text-muted-foreground hover:text-foreground"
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
        )}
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
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const current = locationsField.state.value;
                    locationsField.handleChange([
                      ...current,
                      {
                        countryIso2: '',
                        cityName: '',
                        countryName: '',
                        latitude: null,
                        longitude: null,
                      },
                    ]);
                  }}
                  className="flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Location
                </Button>
              )}
            </form.AppField>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form.AppField name="locations">
            {(locationsField) => (
              <>
                {locationsField.state.value.map((location, index) => (
                  <LocationItem
                    key={index}
                    location={location}
                    index={index}
                    countries={countries}
                    countriesLoading={countriesLoading}
                    onUpdate={(updatedLocation) => {
                      const current = locationsField.state.value;
                      const newLocations = [...current];
                      newLocations[index] = updatedLocation;
                      locationsField.handleChange(newLocations);
                    }}
                    onRemove={() => {
                      const current = locationsField.state.value;
                      locationsField.handleChange(current.filter((_, i) => i !== index));
                    }}
                    canRemove={locationsField.state.value.length > 1}
                  />
                ))}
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
                  id="forSale"
                  checked={field.state.value}
                  onCheckedChange={(checked) => field.handleChange(checked as boolean)}
                />
                <Label htmlFor="forSale" className="font-normal cursor-pointer">
                  List this item for sale in the marketplace
                </Label>
              </div>
            )}
          </form.AppField>

          <form.AppField name="forSale">
            {(forSaleField) => (
              forSaleField.state.value && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <form.AppField name="price">
                      {(field) => (
                        <div className="space-y-2">
                          <Label>Price</Label>
                          <Input
                            type="number"
                            value={field.state.value}
                            onChange={(e) => field.handleChange(Number(e.target.value))}
                            required
                          />
                        </div>
                      )}
                    </form.AppField>

                    <form.AppField name="currency">
                      {(field) => (
                        <div className="space-y-2">
                          <Label>Currency</Label>
                          <Select
                            value={field.state.value}
                            onValueChange={(value) => field.handleChange(value)}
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
                          id="isTop"
                          checked={field.state.value}
                          onCheckedChange={(checked) => field.handleChange(checked as boolean)}
                        />
                        <Label htmlFor="isTop" className="font-normal cursor-pointer">
                          Feature as top listing (premium placement)
                        </Label>
                      </div>
                    )}
                  </form.AppField>
                </div>
              )
            )}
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
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                {cancelLabel}
              </Button>
            )}
            <form.SubmitButton
              disabled={!canSubmit || isSubmitting}
              loading={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : submitLabel}
            </form.SubmitButton>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}

