import {
  Avatar,
  Box,
  Button,
  Container,
  Grid,
  MenuItem,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuthContext } from "../contexts/AuthContext";
import { IUserProfile } from "../interfaces/IUserProfile";
import { getUserProfiles } from "../services/userProfileService";

const destinations = [
  "Evropa",
  "Asie",
  "Severní Amerika",
  "Jižní Amerika",
  "Afrika",
  "Austrálie a Oceánie",
];
const interests = [
  "Hiking",
  "Camping",
  "Cultural Tours",
  "Beach",
  "Adventure Sports",
  "City Tours",
];

const TravelMatch: React.FC = () => {
  const { currentUser } = useAuthContext();
  const [selectedDestination, setSelectedDestination] = useState("");
  const [selectedInterest, setSelectedInterest] = useState("");
  const [travelPartners, setTravelPartners] = useState<IUserProfile[]>([]);

  useEffect(() => {
    if (currentUser?.uid) {
      getUserProfiles(currentUser?.uid).then((userProfiles) => {
        setTravelPartners(userProfiles);
      });
    } else {
      setTravelPartners([]);
    }
  }, [currentUser?.uid]);

  const handleSearch = () => {
    // Implement search logic here
    console.log(
      `Searching profiles for ${selectedDestination}, ${selectedInterest}`
    );
  };

  return (
    <Container>
      <Box sx={{ paddingY: 4 }}>
        <Typography variant="h4" gutterBottom textAlign="center">
          Cestovatelská Seznamka
        </Typography>
        <Typography variant="body1" paragraph textAlign="center">
          Najděte partnery na cestování podle destinace a zájmů.
        </Typography>

        <Box sx={{ marginY: 4, textAlign: "center" }}>
          <TextField
            select
            label="Destinace"
            value={selectedDestination}
            onChange={(e) => setSelectedDestination(e.target.value)}
            variant="outlined"
            sx={{ margin: 1, minWidth: 200 }}
          >
            {destinations.map((destination) => (
              <MenuItem key={destination} value={destination}>
                {destination}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="Zájmy"
            value={selectedInterest}
            onChange={(e) => setSelectedInterest(e.target.value)}
            variant="outlined"
            sx={{ margin: 1, minWidth: 200 }}
          >
            {interests.map((interest) => (
              <MenuItem key={interest} value={interest}>
                {interest}
              </MenuItem>
            ))}
          </TextField>

          <Button
            variant="contained"
            color="primary"
            onClick={handleSearch}
            sx={{ margin: 1, minWidth: 150 }}
            disabled={!selectedDestination || !selectedInterest}
          >
            Vyhledat
          </Button>
        </Box>

        {/* Results Section */}
        <Grid container spacing={4}>
          {travelPartners
            .filter(
              (profile) =>
                (!selectedDestination ||
                  profile.countriesToVisit?.includes(selectedDestination)) &&
                (!selectedInterest ||
                  profile.interests?.includes(selectedInterest))
            )
            .map((profile, index) => (
              <Grid item xs={12} sm={6} md={4} key={index}>
                <Paper elevation={3} sx={{ padding: 2, textAlign: "center" }}>
                  <Avatar
                    src={profile.profilePictureUrl}
                    alt={profile.displayName}
                    sx={{ width: 56, height: 56, margin: "auto" }}
                  />
                  <Typography variant="h6">{profile.displayName}</Typography>
                  <Typography variant="body2">{profile.bio}</Typography>
                  <Typography variant="body2">
                    Destinace: {profile.countriesToVisit?.join(",")}
                  </Typography>
                  <Typography variant="body2">
                    Zájmy: {profile.interests?.join(", ")}
                  </Typography>
                  <Button
                    component={Link}
                    to={`/profile/${profile.userId}`}
                    variant="contained"
                    color="primary"
                    sx={{ marginTop: 2 }}
                  >
                    Zobrazit Profil
                  </Button>
                </Paper>
              </Grid>
            ))}
        </Grid>
      </Box>
    </Container>
  );
};

export default TravelMatch;
