import { useNavigate } from '@tanstack/react-router';
import { useAuth } from '@/contexts/auth/auth-context';
import { PageLayout } from '@/components/common/page-layout';
import { createListing } from '@/services/listings/listings-service';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { ListingForm } from '@/components/forms/listings/listing-form';
import { Card, CardContent } from '@/components/ui/card';

const CreateListingPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const handleSubmit = async (data: Parameters<typeof createListing>[0]) => {
    if (!currentUser) {
      throw new Error('You must be logged in to create a listing');
    }

    const newListing = await createListing(data, currentUser.id);

    // Navigate to the new listing
    navigate({
      to: '/me/listings/$id',
      params: { id: newListing.id },
    });
  };

  if (!currentUser) {
    return (
      <PageLayout title="Create Listing">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Please log in to create a listing
            </p>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title="Create New Listing"
      maxWidth="lg"
    >
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => navigate({ to: '/me/listings' })}
        className="mb-6 flex items-center gap-2"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Listings
      </Button>

      {/* Form */}
      <ListingForm
        onSubmit={handleSubmit}
        onCancel={() => navigate({ to: '/me/listings' })}
        submitLabel="Create Listing"
        cancelLabel="Cancel"
      />
    </PageLayout>
  );
};

export default CreateListingPage;
