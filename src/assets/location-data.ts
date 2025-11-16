// Types
export interface City {
  city: string;
  lat: number;
  lng: number;
  country: string;
  iso2: string;
  name: string;
}

export interface Country {
  name: string;
  iso2: string;
  iso3: string;
  lat: number;
  lng: number;
  flag: string;
}

// Lazy loading cache
let countriesCache: Record<string, Country> | null = null;
let citiesCache: Record<string, City[]> | null = null;

// Lazy load countries
export async function getCountries(): Promise<Record<string, Country>> {
  if (countriesCache) {
    return countriesCache;
  }
  
  // Vite handles JSON imports automatically - use dynamic import for code splitting
  // @ts-expect-error - Vite handles JSON imports
  const module = await import('./countries.json');
  countriesCache = module.default as Record<string, Country>;
  return countriesCache;
}

// Lazy load cities
export async function getCities(): Promise<Record<string, City[]>> {
  if (citiesCache) {
    return citiesCache;
  }
  
  // Vite handles JSON imports automatically - use dynamic import for code splitting
  // @ts-expect-error - Vite handles JSON imports
  const module = await import('./cities.json');
  citiesCache = module.default as Record<string, City[]>;
  return citiesCache;
}

// Get cities for a specific country (lazy loads only if needed)
export async function getCitiesByCountry(iso2: string): Promise<City[]> {
  const cities = await getCities();
  return cities[iso2] || [];
}

// Get country by ISO2
export async function getCountry(iso2: string): Promise<Country | undefined> {
  const countries = await getCountries();
  return countries[iso2];
}

// Get country by name
export async function getCountryByName(name: string): Promise<Country | undefined> {
  const countries = await getCountries();
  return Object.values(countries).find((c) => c.name === name);
}

// Synchronous getters (for components that need immediate access)
// These will trigger loading if not already cached
let countriesPromise: Promise<Record<string, Country>> | null = null;
let citiesPromise: Promise<Record<string, City[]>> | null = null;

export function useCountries(): Record<string, Country> {
  if (!countriesCache) {
    if (!countriesPromise) {
      countriesPromise = getCountries();
    }
    throw countriesPromise; // Suspense pattern
  }
  return countriesCache;
}

export function useCities(): Record<string, City[]> {
  if (!citiesCache) {
    if (!citiesPromise) {
      citiesPromise = getCities();
    }
    throw citiesPromise; // Suspense pattern
  }
  return citiesCache;
}

