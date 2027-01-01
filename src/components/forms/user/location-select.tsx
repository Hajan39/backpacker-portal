import { Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCitiesByCountry, useCountries } from "@/hooks/use-location-data";
import { cn } from "@/lib/utils";
import { countryName } from "@/utils/job-format";

export type LocationData = {
  countryIso2: string;
  cityName: string;
  countryName: string;
  latitude: number | null;
  longitude: number | null;
};

type LocationSelectProps = {
  value: string | LocationData | null;
  onChange: (value: string | LocationData) => void;
  label?: string;
  /** A key of `help.json`. */
  help?: string;
  placeholder?: string;
  className?: string;
  error?: string;
  returnStructured?: boolean; // If true, returns LocationData instead of string
};

export function LocationSelect({
  value,
  onChange,
  label,
  help,
  placeholder,
  className,
  error,
  returnStructured = false,
}: LocationSelectProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const defaultPlaceholder =
    placeholder || t("location.selectPlaceholder", "Select location...");
  const id = useId();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCountryIso2, setSelectedCountryIso2] = useState<string | null>(
    null
  );

  const { countries, loading: countriesLoading } = useCountries();
  const { cities, loading: citiesLoading } =
    useCitiesByCountry(selectedCountryIso2);

  // Parse current value to extract country and city
  useEffect(() => {
    if (value && countries) {
      let countryIso2: string | null = null;

      if (typeof value === "string") {
        // Try to find country by name in value
        const countryEntry = Object.values(countries).find((c) =>
          value.toLowerCase().includes(c.name.toLowerCase())
        );
        if (countryEntry) {
          countryIso2 = countryEntry.iso2;
        }
      } else if (value && "countryIso2" in value) {
        // Structured data
        // A saved place has only the name of its country.
        countryIso2 =
          value.countryIso2 ||
          Object.values(countries).find((c) => c.name === value.countryName)
            ?.iso2 ||
          null;
      }

      setSelectedCountryIso2(countryIso2);
    } else {
      setSelectedCountryIso2(null);
    }
  }, [value, countries]);

  // Combine countries and cities for search
  const searchableItems = useMemo(() => {
    const items: Array<{
      type: "country" | "city";
      value: string;
      label: string;
      countryIso2?: string;
      countryName?: string;
    }> = [];

    // Add countries
    if (countries) {
      Object.values(countries)
        .map((country) => ({
          ...country,
          shown: countryName(country.iso2, language),
        }))
        .sort((a, b) => a.shown.localeCompare(b.shown, language))
        .forEach((country) => {
          items.push({
            type: "country",
            value: country.name,
            label: country.shown,
            countryIso2: country.iso2,
            countryName: country.name,
          });
        });
    }

    // Add cities if country is selected
    if (selectedCountryIso2 && cities) {
      cities.forEach((city) => {
        const savedName = countries?.[selectedCountryIso2]?.name || "";
        items.push({
          type: "city",
          value: `${city.city}, ${savedName}`,
          label: `${city.city}, ${countryName(selectedCountryIso2, language)}`,
          countryIso2: selectedCountryIso2,
          countryName: savedName,
        });
      });
    }

    return items;
  }, [countries, cities, selectedCountryIso2, language]);

  // Filter items based on search query
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) {
      return searchableItems;
    }

    const query = searchQuery.toLowerCase();
    return searchableItems.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        item.value.toLowerCase().includes(query)
    );
  }, [searchableItems, searchQuery]);

  const handleSelect = (item: (typeof searchableItems)[0]) => {
    if (item.type === "country") {
      // If country is selected, set it and keep popover open for city selection
      setSelectedCountryIso2(item.countryIso2 || null);
      setSearchQuery("");
      // The country alone counts too, if the member stops here.
      if (returnStructured && item.countryIso2 && item.countryName) {
        onChange({
          countryIso2: item.countryIso2,
          cityName: "",
          countryName: item.countryName,
          latitude: null,
          longitude: null,
        });
      }
    } else {
      // City selected, close and set value
      if (returnStructured && item.countryIso2 && item.countryName) {
        // Extract city name from item.value (format: "City, Country")
        const cityName = item.value.split(",")[0].trim();
        // Find city data for coordinates
        const cityData = cities?.find((c) => c.city === cityName);
        const locationData: LocationData = {
          countryIso2: item.countryIso2,
          cityName,
          countryName: item.countryName,
          latitude: cityData?.lat || null,
          longitude: cityData?.lng || null,
        };
        onChange(locationData);
      } else {
        onChange(item.value);
      }
      setOpen(false);
      setSearchQuery("");
      setSelectedCountryIso2(null); // Reset country selection after city is chosen
    }
  };

  const displayValue = (() => {
    if (!value) {
      return defaultPlaceholder;
    }

    if (typeof value === "string") {
      // If it's already in "City, Country" format, return as is
      // Otherwise try to format it
      if (value.includes(",")) {
        return value;
      }
      return value;
    }

    if (value && "cityName" in value) {
      const iso2 =
        value.countryIso2 ||
        Object.values(countries ?? {}).find((c) => c.name === value.countryName)
          ?.iso2;
      const country = iso2 ? countryName(iso2, language) : value.countryName;
      return (
        [value.cityName, country].filter(Boolean).join(", ") ||
        defaultPlaceholder
      );
    }

    return defaultPlaceholder;
  })();
  const isLoading = countriesLoading || (selectedCountryIso2 && citiesLoading);

  return (
    <div className={className}>
      {label && (
        <Label
          className="mb-1.5 block text-sm"
          help={help}
          htmlFor={id}
          id={`${id}-label`}
        >
          {label}
        </Label>
      )}
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger asChild>
          <Button
            aria-expanded={open}
            aria-label={label ? undefined : defaultPlaceholder}
            aria-labelledby={label ? `${id}-label ${id}` : undefined}
            className={cn(
              "h-9 w-full justify-between text-sm",
              !value && "text-muted-foreground",
              error && "border-danger"
            )}
            id={id}
            role="combobox"
            variant="outline"
          >
            <div className="flex items-center gap-2 truncate">
              <span className="truncate text-sm">
                {displayValue === defaultPlaceholder
                  ? t(
                      "location.selectCountryFirst",
                      "First select country, then city"
                    )
                  : displayValue}
              </span>
            </div>
            <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="z-[1000] w-[var(--radix-popover-trigger-width)] p-0"
        >
          <Command shouldFilter={false}>
            <div className="border-b px-3 py-2">
              <p className="text-muted-foreground text-xs">
                {selectedCountryIso2
                  ? t(
                      "location.selectCity",
                      "Select a city from the list below"
                    )
                  : t(
                      "location.selectCountryThenCity",
                      "First select a country, then choose a city"
                    )}
              </p>
            </div>
            <CommandInput
              onValueChange={setSearchQuery}
              placeholder={t(
                "location.searchPlaceholder",
                "Search country or city..."
              )}
              value={searchQuery}
            />
            <CommandList>
              {(() => {
                if (isLoading) {
                  return (
                    <div className="py-6 text-center text-muted-foreground text-sm">
                      {t("common.loading", "Loading...")}
                    </div>
                  );
                }
                if (filteredItems.length === 0) {
                  return (
                    <CommandEmpty>
                      {t("location.noLocationFound", "No location found.")}
                    </CommandEmpty>
                  );
                }
                return (
                  <>
                    {selectedCountryIso2 && (
                      <CommandGroup heading={t("location.cities", "Cities")}>
                        {filteredItems
                          .filter((item) => item.type === "city")
                          .map((item) => (
                            <CommandItem
                              key={item.value}
                              onSelect={() => handleSelect(item)}
                              value={item.value}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  (
                                    typeof value === "string"
                                      ? value === item.value
                                      : value &&
                                        "cityName" in value &&
                                        value.cityName ===
                                          item.value.split(",")[0]
                                  )
                                    ? "opacity-100"
                                    : "opacity-0"
                                )}
                              />
                              {item.label}
                            </CommandItem>
                          ))}
                      </CommandGroup>
                    )}
                    <CommandGroup
                      heading={
                        selectedCountryIso2
                          ? t("location.otherCountries", "Other Countries")
                          : t("location.countries", "Countries")
                      }
                    >
                      {filteredItems
                        .filter((item) => item.type === "country")
                        .map((item) => (
                          <CommandItem
                            key={item.value}
                            onSelect={() => handleSelect(item)}
                            value={item.value}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                value === item.value
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                            {item.label}
                          </CommandItem>
                        ))}
                    </CommandGroup>
                    {selectedCountryIso2 && (
                      <CommandGroup>
                        <CommandItem
                          className="text-muted-foreground"
                          onSelect={() => {
                            setSelectedCountryIso2(null);
                            setSearchQuery("");
                          }}
                        >
                          {t("location.backToCountries", "← Back to countries")}
                        </CommandItem>
                      </CommandGroup>
                    )}
                  </>
                );
              })()}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {error && <p className="mt-1 text-danger text-sm">{error}</p>}
    </div>
  );
}
