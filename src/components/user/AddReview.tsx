import { Box, Button, Rating, TextField } from "@mui/material";
import { Timestamp, addDoc, collection } from "firebase/firestore";
import React, { useState } from "react";
import { useAuthContext } from "../../contexts/AuthContext";
import { db } from "../../settings/firebase";

interface AddReviewProps {
  userId: string;
}

const AddReview: React.FC<AddReviewProps> = ({ userId }) => {
  const [rating, setRating] = useState<number | null>(0);
  const [comment, setComment] = useState("");
  const { currentUser } = useAuthContext();

  const handleAddReview = async () => {
    if (rating === null || comment.trim() === "") return;

    await addDoc(collection(db, "reviews"), {
      userId,
      reviewerId: currentUser?.uid,
      rating,
      comment,
      timestamp: Timestamp.fromDate(new Date()),
    });

    setRating(0);
    setComment("");
  };

  return (
    <Box>
      <Rating
        value={rating}
        onChange={(event, newValue) => setRating(newValue)}
      />
      <TextField
        label="Vaše recenze"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        fullWidth
        multiline
      />
      <Button variant="contained" color="primary" onClick={handleAddReview}>
        Přidat recenzi
      </Button>
    </Box>
  );
};

export default AddReview;
