import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { PageLayout } from "@/components/common/page-layout";
import {
  ListingForm,
  listingToFormData,
} from "@/components/forms/listings/listing-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  deleteListing,
  getListingWithDetails,
  publishListing,
  unpublishListing,
  updateListing,
} from "@/services/listings/listings-service";
import type { CreateListingData, ListingWithDetails } from "@/types/listings";

const EditListingPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { id } = useParams({ from: "/me/listings/$id" });
  const [listing, setListing] = useState<ListingWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadListing = async () => {
      try {
        const data = await getListingWithDetails(id);
        setListing(data);
      } catch (err) {
        console.error("Error loading listing:", err);
        setError(err instanceof Error ? err.message : "Failed to load listing");
      } finally {
        setLoading(false);
      }
    };

    loadListing();
  }, [id]);

  const handleSubmit = async (data: CreateListingData) => {
    if (!(currentUser && listing)) {
      throw new Error("You must be logged in and own this listing to edit it");
    }

    // Convert CreateListingData to UpdateListingData by adding listing_id to locations
    const updateData = {
      ...data,
      locations: data.locations?.map((loc) => ({
        ...loc,
        listing_id: id,
      })),
    };

    await updateListing(id, updateData);

    // Handle sale status change
    const isForSale = data.status === "for_sale";
    if (isForSale && listing.status !== "for_sale") {
      await publishListing(id, {
        price: data.sale?.price || 0,
        currency: (data.sale?.currency || "CZK") as "CZK" | "EUR" | "USD",
      });
    } else if (!isForSale && listing.status === "for_sale") {
      await unpublishListing(id);
    } else if (isForSale && data.sale) {
      // Update price if already for sale
      await publishListing(id, {
        price: data.sale.price,
        currency: (data.sale.currency || "CZK") as "CZK" | "EUR" | "USD",
      });
    }

    // Navigate back to my listings
    navigate({ to: "/me/listings" });
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this listing?")) {
      return;
    }

    try {
      await deleteListing(id);
      navigate({ to: "/me/listings" });
    } catch (err) {
      console.error("Error deleting listing:", err);
      setError(err instanceof Error ? err.message : "Failed to delete listing");
    }
  };

  if (loading) {
    return (
      <PageLayout title="Edit Listing">
        <div className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </PageLayout>
    );
  }

  if (error && !listing) {
    return (
      <PageLayout title="Edit Listing">
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg bg-red-50 p-4 text-red-800">{error}</div>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (!(currentUser && listing)) {
    return (
      <PageLayout title="Edit Listing">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Listing not found
            </p>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  return (
    <PageLayout maxWidth="lg" title="Edit Listing">
      {/* Back Button */}
      <Button
        className="mb-6 flex items-center gap-2"
        onClick={() => navigate({ to: "/me/listings" })}
        variant="ghost"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Listings
      </Button>

      {/* Header with Delete Button */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-2xl text-gray-900">Edit Listing</h1>
          <Badge className="mt-2 capitalize" variant="secondary">
            {listing.status?.replaceAll("_", " ") ?? ""}
          </Badge>
        </div>
        <Button
          className="flex items-center gap-2"
          onClick={handleDelete}
          size="sm"
          variant="destructive"
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-800">
          {error}
        </div>
      )}

      {/* Form */}
      <ListingForm
        cancelLabel="Cancel"
        initialValues={listingToFormData(listing)}
        onCancel={() => navigate({ to: "/me/listings" })}
        onSubmit={handleSubmit}
        submitLabel="Save Changes"
      />
    </PageLayout>
  );
};

export default EditListingPage;
