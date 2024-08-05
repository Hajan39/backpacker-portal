import { Box, Paper, Rating, Typography } from "@mui/material";
import {
  Timestamp,
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { db } from "../../settings/firebase";

interface Review {
  id: string;
  userId: string;
  reviewerId: string;
  rating: number;
  comment: string;
  timestamp: Timestamp;
}

interface ReviewsProps {
  userId: string;
}

const Reviews: React.FC<ReviewsProps> = ({ userId }) => {
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    const q = query(
      collection(db, "reviews"),
      where("userId", "==", userId),
      orderBy("timestamp", "desc")
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const revs: Review[] = [];
      querySnapshot.forEach((doc) => {
        revs.push({ id: doc.id, ...doc.data() } as Review);
      });
      setReviews(revs);
    });

    return () => unsubscribe();
  }, [userId]);

  return (
    <Box>
      {reviews.map((review) => (
        <Paper key={review.id} sx={{ margin: 1, padding: 1 }}>
          <Typography variant="body1">
            Hodnocení: <Rating value={review.rating} readOnly />
          </Typography>
          <Typography variant="body2">{review.comment}</Typography>
          <Typography variant="caption" color="textSecondary">
            {new Date(review.timestamp.toDate()).toLocaleString()}
          </Typography>
        </Paper>
      ))}
    </Box>
  );
};

export default Reviews;
