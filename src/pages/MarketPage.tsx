import { Add, Search } from "@mui/icons-material";
import {
  Box,
  Container,
  Fab,
  Grid,
  IconButton,
  InputBase,
  Paper,
  Typography
} from "@mui/material";
import React from "react";
import CountryRegionSelect from "../components/common/CountryRegionSelect";

const MarketPage: React.FC = () => {
  const handleSearch = () => {
    // Implement search logic here
  };

  return (
    <Container>
      <Box sx={{ paddingY: 4, textAlign: "center" }}>
        <Typography variant="h4" gutterBottom textAlign="center">
          Marketplace
        </Typography>
        <Typography variant="body1" paragraph textAlign="center">
          Vyhledejte auta a vybavení podle lokace.
        </Typography>
        <Paper
          sx={{ justifySelf: "center", p: '2px 4px', display: 'flex', alignItems: 'center', width: 400 }}
        >
          <InputBase
            sx={{ ml: 1, flex: 1 }}
            placeholder="Search Marketplace"
            inputProps={{ 'aria-label': 'search google maps' }}
          />
          <IconButton type="button" sx={{ p: '10px' }} aria-label="search">
            <Search />
          </IconButton>
        </Paper>


        <Box sx={{ marginY: 4, textAlign: "center", display: "flex", justifyContent: "row" }}>
          <CountryRegionSelect onSave={handleSearch} />


        </Box>

        {/* Results Section */}
        <Grid container spacing={4}>
          {/* Example Item */}
          <Grid item xs={12} sm={6} md={4}>
            <Paper elevation={3} sx={{ padding: 2, textAlign: "center" }}>
              <Typography variant="h6">Název produktu</Typography>
              <Typography variant="body2">Popis produktu zde</Typography>
              <Typography variant="body2">
                Lokalita
              </Typography>
            </Paper>
          </Grid>
          {/* Add more items as needed */}
        </Grid>
      </Box>
      <Fab href="/new-listing"><Add /></Fab>
    </Container>
  );
};

export default MarketPage;
