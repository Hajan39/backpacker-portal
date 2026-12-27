// Types
export type City = {
  city: string;
  lat: number;
  lng: number;
  country: string;
  iso2: string;
  name: string;
};

export type Country = {
  name: string;
  iso2: string;
  iso3: string;
  lat: number;
  lng: number;
  flag: string;
};

// Cities are split into one static file per country (public/data/cities), so
// picking a location downloads kilobytes instead of the whole world.
const CITIES_PATH = `${import.meta.env.BASE_URL}data/cities`;
const ISO2_REGEX = /^[A-Z]{2}$/;

// Lazy loading cache
let countriesCache: Record<string, Country> | null = null;
const citiesByCountryCache = new Map<string, Promise<City[]>>();

async function fetchJson<T>(file: string): Promise<T> {
  const response = await fetch(`${CITIES_PATH}/${file}.json`);
  if (!response.ok) {
    throw new Error(`Failed to load city data (${response.status})`);
  }
  return (await response.json()) as T;
}

// Lazy load countries
export async function getCountries(): Promise<Record<string, Country>> {
  if (countriesCache) {
    return countriesCache;
  }

  // Vite handles JSON imports automatically - use dynamic import for code splitting
  const module = await import("./countries.json");
  countriesCache = module.default as Record<string, Country>;
  return countriesCache;
}

// Get cities for a specific country (lazy loads only if needed)
export function getCitiesByCountry(iso2: string): Promise<City[]> {
  if (!ISO2_REGEX.test(iso2)) {
    return Promise.resolve([]);
  }

  let request = citiesByCountryCache.get(iso2);
  if (!request) {
    request = fetchJson<City[]>(iso2).catch((error: unknown) => {
      // Do not cache failures, so the next attempt can succeed.
      citiesByCountryCache.delete(iso2);
      throw error;
    });
    citiesByCountryCache.set(iso2, request);
  }
  return request;
}

// Get country by name
export async function getCountryByName(
  name: string
): Promise<Country | undefined> {
  const countries = await getCountries();
  return Object.values(countries).find((c) => c.name === name);
}
