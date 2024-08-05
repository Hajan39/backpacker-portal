import { Card, CardContent, CircularProgress, Container, Grid, Typography } from "@mui/material";
import React, { useCallback, useEffect, useState } from "react";
import fetchJobOffers from "../services/fetchJobOffers";

const JobOffersPage: React.FC = () => {
  const [jobOffers, setJobOffers] = useState<any[]>([]);
  const [lastVisible, setLastVisible] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const itemsPerPage = 10;

  const loadMoreJobOffers = useCallback(async () => {
    console.log("LOAD");

    setLoading(true);
    const { jobOffers: newJobOffers, lastDoc } = await fetchJobOffers(lastVisible, itemsPerPage);
    setJobOffers((prevJobOffers) => [...prevJobOffers, ...newJobOffers]);
    setLastVisible(lastDoc);
    setLoading(false);
    setHasMore(newJobOffers.length === itemsPerPage);
  }, [lastVisible]);

  useEffect(() => {
    loadMoreJobOffers();
  }, [loadMoreJobOffers]);

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Job Offers
      </Typography>
      <Grid container spacing={3}>
        {jobOffers.map((job, index) => (
          <Grid item xs={12} sm={6} md={4} key={job.id}>
            <Card>
              <CardContent>
                <Typography variant="h6">{job.title}</Typography>
                <Typography variant="body2" color="textSecondary">
                  {job.description.substr(0, 100)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      {loading && (
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <CircularProgress />
        </div>
      )}

    </Container>
  );
};

export default JobOffersPage;
