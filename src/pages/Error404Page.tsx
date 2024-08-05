import { Box, Button, Typography } from "@mui/material";
import React from "react";
import { Link } from "react-router-dom";

const Error404Page: React.FC = () => {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        textAlign: "center",
      }}
    >
      <Typography variant="h1" sx={{ fontSize: "10rem", color: "#ff6f61" }}>
        404
      </Typography>
      <Typography variant="h4" sx={{ marginBottom: 2 }}>
        Oops! Stránka nenalezena.
      </Typography>
      <Typography variant="body1" sx={{ marginBottom: 4 }}>
        Zdá se, že jste zabloudili do neznámých vod. Možná hledáte něco jiného?
      </Typography>
      <Button
        variant="contained"
        color="primary"
        component={Link}
        to="/"
        sx={{ marginBottom: 2 }}
      >
        Zpět na domovskou stránku
      </Button>
      <Typography variant="body2" color="textSecondary">
        Pokud stále nevíte, co dělat, zkuste naši{" "}
        <Link to="/contact">stránku s kontakty</Link> nebo{" "}
        <Link to="/faq">FAQ</Link>.
      </Typography>
    </Box>
  );
};

export default Error404Page;
