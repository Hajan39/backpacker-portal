import {
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  Container,
  Grid,
  Paper,
  Typography,
} from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";

export interface HomePageProps {}

const HomePage: React.FunctionComponent<HomePageProps> = () => {
  const { t } = useTranslation();

  return (
    <div>
      <Container sx={{ paddingY: 4 }}>
        <Typography variant="h4" gutterBottom textAlign="center">
          {t("title")}
        </Typography>
        <Typography variant="body1" paragraph textAlign="center">
          Najděte cestovní partnery, prodejte a nakupte vybavení, a objevte
          jedinečné nabídky práce a ubytování.
        </Typography>

        <Grid container spacing={4} justifyContent="center">
          <Grid item xs={12} sm={6} md={4}>
            <Card elevation={3} sx={{ padding: 2, textAlign: "center" }}>
              <CardMedia
                component="img"
                alt="green iguana"
                height="140"
                image="/images/camper.webp"
              />
              <CardContent>
                <Typography variant="h6">Marketplace</Typography>
                <Typography variant="body2">
                  Kupujte a prodávejte auta a vybavení snadno a bezpečně.
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <Card elevation={3} sx={{ padding: 2, textAlign: "center" }}>
              <CardMedia
                component="img"
                alt="green iguana"
                height="140"
                image="/images/backpacker.webp"
              />
              <CardContent>
                <Typography variant="h6">Cestovatelská Seznamka</Typography>
                <Typography variant="body2">
                  Najděte cestovní partnery, sdílejte zážitky a plánujte
                  společné cesty.
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <Card elevation={3} sx={{ padding: 2, textAlign: "center" }}>
              <CardMedia
                component="img"
                alt="green iguana"
                height="140"
                image="/images/jobs.webp"
              />
              <CardContent>
                <Typography variant="h6">Nabídky Práce</Typography>
                <Typography variant="body2">
                  Procházejte nabídky práce přizpůsobené pro backpackery.
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Box
          textAlign="center"
          justifyContent={"space-around"}
          display={"flex"}
          flexDirection={"row"}
          mt={2}
          sx={{ flexWrap: "wrap" }}
        >
          <Button variant="contained" color="primary" sx={{ margin: 1 }}>
            Procházet Marketplace
          </Button>
          <Button variant="contained" color="primary" sx={{ margin: 1 }}>
            Registrujte se Zdarma
          </Button>
          <Button variant="contained" color="primary" sx={{ margin: 1 }}>
            Zobrazit Nabídky Práce
          </Button>
        </Box>

        <Paper elevation={3} sx={{ padding: 2, marginY: 4 }}>
          <Typography variant="h5" gutterBottom>
            Reference
          </Typography>
          <Typography variant="body2">
            "Díky této platformě jsem našel skvělé společníky na cestu po Asii."
            - Petr, cestovatel
          </Typography>
          <Typography variant="body2">
            "Backpacker Portal mi pomohl rychle a bezpečně prodat mé staré
            vybavení." - Jana, backpackerka
          </Typography>
        </Paper>
      </Container>
    </div>
  );
};

export default HomePage;
