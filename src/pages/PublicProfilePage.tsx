import { Avatar, Box, Container, Grid, Paper, Typography } from "@mui/material";
import React from "react";
import { useParams } from "react-router-dom";
import AddReview from "../components/user/AddReview";
import Messages from "../components/user/Messages";
import Reviews from "../components/user/Reviews";
import SendMessage from "../components/user/SendMessage";
const profiles = [
  {
    id: "1",
    name: "Jan Novák",
    description: "Cestovatel a dobrodruh.",
    photo: "path/to/photo1.jpg",
  },
  {
    id: "2",
    name: "Petr Svoboda",
    description: "Milovník přírody a kempování.",
    photo: "path/to/photo2.jpg",
  },
  // další profily...
];
const UserProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const profile = profiles.find((p) => p.id === id);

  if (!profile) {
    return (
      <Container>
        <Box sx={{ paddingY: 4 }}>
          <Typography variant="h4" gutterBottom textAlign="center">
            Profil nenalezen
          </Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container>
      <Box sx={{ paddingY: 4 }}>
        <Paper elevation={3} sx={{ padding: 3 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4} md={3}>
              <Avatar
                alt={profile.name}
                src={profile.photo}
                sx={{ width: 150, height: 150 }}
              />
            </Grid>
            <Grid item xs={12} sm={8} md={9}>
              <Typography variant="h4" gutterBottom>
                {profile.name}
              </Typography>
              <Typography variant="body1" paragraph>
                {profile.description}
              </Typography>
              <Typography variant="h6" gutterBottom>
                Recenze:
              </Typography>
              <Reviews userId={profile.id} />
              <AddReview userId={profile.id} />
              <SendMessage receiverId={profile.id} />
              <Messages chatUserId={profile.id} />
            </Grid>
          </Grid>
        </Paper>
      </Box>
    </Container>
  );
};

export default UserProfile;
