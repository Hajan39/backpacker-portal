import { Box, Button, TextField, Typography } from "@mui/material";
import { Timestamp, addDoc, collection } from "firebase/firestore";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../contexts/AuthContext";
import { db } from "../settings/firebase";

const AddJobOffer: React.FC = () => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const { currentUser: user } = useAuthContext();
  const navigate = useNavigate();

  const handleSubmit = async () => {
    if (title && description && location) {
      await addDoc(collection(db, "jobOffers"), {
        title,
        description,
        location,
        createdAt: Timestamp.fromDate(new Date()),
        userId: user?.uid,
      });
      navigate("/job-offers");
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Přidat novou nabídku práce
      </Typography>
      <TextField
        label="Název"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        fullWidth
        margin="normal"
      />
      <TextField
        label="Popis"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        fullWidth
        multiline
        rows={4}
        margin="normal"
      />
      <TextField
        label="Místo"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        fullWidth
        margin="normal"
      />
      <Button variant="contained" color="primary" onClick={handleSubmit}>
        Přidat nabídku
      </Button>
    </Box>
  );
};

export default AddJobOffer;
