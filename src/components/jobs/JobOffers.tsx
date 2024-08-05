import {
  Box,
  Button,
  List,
  ListItem,
  ListItemText,
  Paper,
  Typography,
} from "@mui/material";
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../../contexts/AuthContext";
import { db } from "../../settings/firebase";

interface JobOffer {
  id: string;
  title: string;
  description: string;
  location: string;
  createdAt: Timestamp;
  userId: string;
}

const JobOffers: React.FC = () => {
  const [jobOffers, setJobOffers] = useState<JobOffer[]>([]);
  const { currentUser: user } = useAuthContext();
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, "jobOffers"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const offers: JobOffer[] = [];
      querySnapshot.forEach((doc) => {
        offers.push({ id: doc.id, ...doc.data() } as JobOffer);
      });
      setJobOffers(offers);
    });
    return () => unsubscribe();
  }, []);

  const handleDelete = async (id: string) => {
    await deleteDoc(doc(db, "jobOffers", id));
  };

  const handleReply = (userId: string) => {
    navigate(`/messages/${userId}`);
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Nabídky práce
      </Typography>
      <List>
        {jobOffers.map((offer) => (
          <Paper key={offer.id} sx={{ margin: 1, padding: 2 }}>
            <ListItem>
              <ListItemText
                primary={offer.title}
                secondary={`Místo: ${offer.location} | ${new Date(
                  offer.createdAt.toDate()
                ).toLocaleString()}`}
              />
              <Typography variant="body1">{offer.description}</Typography>
              <Button
                variant="contained"
                color="primary"
                onClick={() => handleReply(offer.userId)}
              >
                Odpovědět
              </Button>
              {user?.uid === offer.userId && (
                <Button
                  variant="contained"
                  color="secondary"
                  onClick={() => handleDelete(offer.id)}
                >
                  Smazat
                </Button>
              )}
            </ListItem>
          </Paper>
        ))}
      </List>
    </Box>
  );
};

export default JobOffers;
