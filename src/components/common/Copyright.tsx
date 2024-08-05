import { Box, BoxProps, Link, Typography } from "@mui/material";
import * as React from "react";

const Copyright: React.FunctionComponent<BoxProps> = (props) => {
  return (
    <Box
      {...props}
      sx={{
        color: "white",
        textAlign: "center",
        paddingY: 2,
        ...props.sx,
      }}
    >
      <Typography variant="body2">
        &copy; {new Date().getFullYear()} Backpacker Portal. Všechna práva
        vyhrazena.
      </Typography>
      <Typography variant="body2">
        <Link href="/contact" color="inherit">
          Kontakt
        </Link>{" "}
        |{" "}
        <Link href="/about" color="inherit">
          O nás
        </Link>{" "}
        |{" "}
        <Link href="/faq" color="inherit">
          FAQ
        </Link>
      </Typography>
    </Box>
  );
};

export default Copyright;
