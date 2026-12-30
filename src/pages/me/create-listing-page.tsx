import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { ListingForm } from "@/components/forms/listings/listing-form";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";
import { clearDraft } from "@/hooks/use-draft";
import { createListing } from "@/services/listings/listings-service";
import { refresh } from "@/settings/refresh";

const CreateListingPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();
  const forRent = useSearch({ from: "/me/listings/create" }).for === "rent";
  // Selling and lending start from different answers.
  const draftName = forRent ? "listing-rent" : "listing";

  const handleSubmit = async (data: Parameters<typeof createListing>[0]) => {
    if (!currentUser) {
      throw new Error(
        t("listings.loginToCreate", "Please log in to create a listing")
      );
    }

    const newListing = await createListing(data, currentUser.id);
    clearDraft(draftName, currentUser.id);
    refresh(queryClient, "listings");

    // Navigate to the new listing
    navigate({
      to: "/me/listings/$id",
      params: { id: newListing.id },
    });
  };

  if (!currentUser) {
    return (
      <PageLayout title={t("listings.create", "Create Listing")}>
        <Card>
          <CardContent>
            <p className="text-center text-muted-foreground">
              {t("listings.loginToCreate", "Please log in to create a listing")}
            </p>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      maxWidth="lg"
      title={t("listings.createNewTitle", "Create New Listing")}
    >
      <SEOHead
        description="Create a new marketplace listing."
        noIndex={true}
        title={t("listings.createNewTitle", "Create New Listing")}
      />
      {/* Back Button */}
      <Button
        className="-mt-3 mb-2 -ml-4 flex items-center gap-2"
        onClick={() => navigate({ to: "/me/listings" })}
        variant="ghost"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("listings.backToMyListings", "Back to My Listings")}
      </Button>

      {/* Form */}
      <ListingForm
        cancelLabel={t("common.cancel", "Cancel")}
        draftName={draftName}
        // Vehicles cannot be lent, so no step depends on the category here.
        initialValues={
          forRent ? { forSale: false, category: "other" } : undefined
        }
        key={draftName}
        onCancel={() => {
          clearDraft(draftName, currentUser.id);
          navigate({ to: "/me/listings" });
        }}
        onSubmit={handleSubmit}
        submitLabel={t("listings.create", "Create Listing")}
      />
    </PageLayout>
  );
};

export default CreateListingPage;
