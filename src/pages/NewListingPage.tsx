import {
  Box,
  Button,
  Container,
  Grid,
  MenuItem,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import React, { useState } from "react";

const vehicleTypes = ["Van", "RV", "Camper Trailer", "Caravan"];
const vehicleEquipment = [
  "Air Conditioning",
  "Heating",
  "Solar Panels",
  "Kitchen",
  "Bathroom",
];
const campingGear = [
  "Tent",
  "Sleeping Bags",
  "Camping Stove",
  "Chairs",
  "Tables",
];

const NewListing: React.FC = () => {
  const [vehicleType, setVehicleType] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [description, setDescription] = useState("");
  const [selectedVehicleEquipment, setSelectedVehicleEquipment] = useState<
    string[]
  >([]);
  const [selectedCampingGear, setSelectedCampingGear] = useState<string[]>([]);

  const handleVehicleEquipmentChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = event.target.value;
    setSelectedVehicleEquipment((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value]
    );
  };

  const handleCampingGearChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = event.target.value;
    setSelectedCampingGear((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value]
    );
  };

  const handleSubmit = () => {
    // Implement submit logic here
    console.log({
      vehicleType,
      make,
      model,
      year,
      description,
      selectedVehicleEquipment,
      selectedCampingGear,
    });
  };

  return (
    <Container>
      <Box sx={{ paddingY: 4 }}>
        <Typography variant="h4" gutterBottom textAlign="center">
          Vytvořit Nový Inzerát
        </Typography>

        <Paper elevation={3} sx={{ padding: 3 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                label="Typ Vozidla"
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                fullWidth
                variant="outlined"
              >
                {vehicleTypes.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Značka"
                value={make}
                onChange={(e) => setMake(e.target.value)}
                fullWidth
                variant="outlined"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                fullWidth
                variant="outlined"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Rok"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                fullWidth
                variant="outlined"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Popis"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                multiline
                rows={4}
                fullWidth
                variant="outlined"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="h6">Vybavení Vozidla</Typography>
              {vehicleEquipment.map((item) => (
                <Box key={item} sx={{ display: "flex", alignItems: "center" }}>
                  <TextField
                    type="checkbox"
                    value={item}
                    checked={selectedVehicleEquipment.includes(item)}
                    onChange={handleVehicleEquipmentChange}
                  />
                  <Typography variant="body2" sx={{ marginLeft: 1 }}>
                    {item}
                  </Typography>
                </Box>
              ))}
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="h6">Vybavení na Kempování</Typography>
              {campingGear.map((item) => (
                <Box key={item} sx={{ display: "flex", alignItems: "center" }}>
                  <TextField
                    type="checkbox"
                    value={item}
                    checked={selectedCampingGear.includes(item)}
                    onChange={handleCampingGearChange}
                  />
                  <Typography variant="body2" sx={{ marginLeft: 1 }}>
                    {item}
                  </Typography>
                </Box>
              ))}
            </Grid>
            <Grid item xs={12}>
              <Button
                variant="contained"
                color="primary"
                onClick={handleSubmit}
                fullWidth
              >
                Vytvořit Inzerát
              </Button>
            </Grid>
          </Grid>
        </Paper>
      </Box>
    </Container>
  );
};

export default NewListing;
