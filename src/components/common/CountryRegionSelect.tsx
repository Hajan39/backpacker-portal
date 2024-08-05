import { Button } from "@mui/material";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import React, { FC, useCallback, useEffect, useState } from "react";

export interface ICountry {
  id: number;
  name: string;
  iso2: string;
  iso3: string;
  lattitude: string;
  longitude: string;
  emoji: string;
  states: IState[];
}
export interface IState {
  id: number;
  name: string;
  state_code: string;
  lattitude: string;
  longitude: string;
  cities: ICity[];
}

export interface ICity {
  id: number;
  name: string;
  lattitude: string;
  longitude: string;
}

interface CountrySingleSelectProps {
  onSave?: (
    country: ICountry | undefined,
    state: IState | undefined,
    city: ICity | undefined
  ) => void;
  onChange?: (
    country: ICountry | undefined,
    state: IState | undefined,
    city: ICity | undefined
  ) => void;
}

const CountryRegionSelect: FC<CountrySingleSelectProps> = ({
  onSave,
  onChange,
}) => {
  const [countries, setCountries] = useState<ICountry[]>([]);

  const [country, setCountry] = useState<ICountry>();
  const [state, setState] = useState<IState>();
  const [city, setCity] = useState<ICity>();

  useEffect(() => {
    fetch("/countries-sm.json")
      .then((response) => response.json())
      .then((data) => setCountries(data));
  }, []);

  const handleStateChange = (item: IState) => {
    setState(item);
    if (country) {
      const ccountry: ICountry = { ...country, states: [] };
      const sstate: IState = { ...item, cities: [] };
      onChange?.(ccountry, sstate, undefined);
    }
    setCity(undefined);
  };

  const handleCountryChange = useCallback(
    (item: ICountry) => {
      if (country) {
        const ccountry: ICountry = { ...item, states: [] };
        onChange?.(ccountry, undefined, undefined);
      }
      setCountry(item);
      setState(undefined);
      setCity(undefined);
    },
    [country, onChange]
  );

  const handleCityChange = useCallback(
    (item: ICity) => {
      setCity(item);
      if (country && state) {
        const ccountry: ICountry = { ...country, states: [] };
        const sstate: IState = { ...state, cities: [] };
        onChange?.(ccountry, sstate, item);
      }
    },
    [country, state, onChange]
  );

  return (
    <React.Fragment>
      <Autocomplete
        fullWidth
        style={{ maxWidth: 300 }}
        id="country-select"
        value={country}
        options={countries}
        autoHighlight
        onChange={(_, selected) => selected && handleCountryChange(selected)}
        getOptionLabel={(option) => option.name}
        renderOption={(props, option) => {
          const { key, ...optionProps } = props;
          return (
            <Box
              key={key}
              component="li"
              sx={{ "& > img": { mr: 2, flexShrink: 0 } }}
              {...optionProps}
            >
              {option.emoji} {option.name} ({option.iso3})
            </Box>
          );
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label={"Choose a country"}
            inputProps={{
              ...params.inputProps,
              autoComplete: "new-password", // disable autocomplete and autofill
            }}
          />
        )}
      />
      <Autocomplete
        disabled={!country?.states}
        fullWidth
        id="state-select"
        style={{ maxWidth: 300 }}
        value={state}
        options={country?.states || []}
        autoHighlight
        onChange={(_, selected) => selected && handleStateChange(selected)}
        getOptionLabel={(option) => option.name}
        renderInput={(params) => (
          <TextField
            {...params}
            label={"Choose a state"}
            inputProps={{
              ...params.inputProps,
              autoComplete: "new-password", // disable autocomplete and autofill
            }}
          />
        )}
      />

      <Autocomplete
        disabled={!state?.cities}
        fullWidth
        id="state-select"
        style={{ maxWidth: 300 }}
        value={city}
        options={state?.cities || []}
        autoHighlight
        onChange={(_, selected) => selected && handleCityChange(selected)}
        getOptionLabel={(option) => option.name}
        renderInput={(params) => (
          <TextField
            {...params}
            label={"Choose a city"}
            inputProps={{
              ...params.inputProps,
              autoComplete: "new-password", // disable autocomplete and autofill
            }}
          />
        )}
      />
      {onSave ? (
        <Button
          variant="contained"
          color="primary"
          onClick={() => country && onSave(country, state, city)}
          sx={{ margin: 1, minWidth: 150 }}
          disabled={!country}
        >
          Vyhledat
        </Button>
      ) : (
        <></>
      )}
    </React.Fragment>
  );
};

export default CountryRegionSelect;
