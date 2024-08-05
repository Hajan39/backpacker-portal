import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import { FC } from "react";
import countries from "../../assets/countries.json";

interface CountrySingleSelectProps {
  label?: string;
  selected: string;
  onChange: (value: string) => void;
}

const CountrySingleSelect: FC<CountrySingleSelectProps> = ({
  selected,
  label,
  onChange,
}) => {
  return (
    <>
      <Autocomplete
        fullWidth
        id="country-select-demo"
        value={countries.find((country) => selected === country.code3)}
        options={countries}
        autoHighlight
        onChange={(_, selected) => selected && onChange(selected.code3)
        }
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
              <img
                loading="lazy"
                width="20"
                srcSet={`https://flagcdn.com/w40/${option.code2.toLowerCase()}.png 2x`}
                src={`https://flagcdn.com/w20/${option.code2.toLowerCase()}.png`}
                alt=""
              />
              {option.name} ({option.code3})
            </Box>
          );
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label={label || "Choose a country"}
            inputProps={{
              ...params.inputProps,
              autoComplete: "new-password", // disable autocomplete and autofill
            }}
          />
        )}
      />
    </>
  );
};

export default CountrySingleSelect