import { useEffect, useState } from "react";
import {
  type City,
  type Country,
  getCities,
  getCitiesByCountry,
  getCountries,
} from "@/assets/location-data";

// Hook for countries (loads once)
export function useCountries() {
  const [countries, setCountries] = useState<Record<string, Country> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    getCountries()
      .then(setCountries)
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);

  return { countries, loading, error };
}

// Hook for all cities (loads once, use sparingly)
export function useCities() {
  const [cities, setCities] = useState<Record<string, City[]> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    getCities()
      .then(setCities)
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);

  return { cities, loading, error };
}

// Hook for cities by country (loads only when country is selected)
export function useCitiesByCountry(iso2: string | null) {
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!iso2) {
      setCities([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    getCitiesByCountry(iso2)
      .then(setCities)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [iso2]);

  return { cities, loading, error };
}
