import type { ListingWithDetails } from "../../types/listings";
import { ListContainer } from "../common/list-container";
import { CardSkeleton } from "../common/list-skeletons";
import { ListingCard } from "./listing-card";

interface ListingsListProps {
  listings: ListingWithDetails[];
  loading: boolean;
  emptyMessage?: string;
  showActions?: boolean;
  onEdit?: (listing: ListingWithDetails) => void;
  onDelete?: (listing: ListingWithDetails) => void;
}

export function ListingsList({
  listings,
  loading,
  emptyMessage = "No listings found.",
  showActions = false,
  onEdit,
  onDelete,
}: ListingsListProps) {
  return (
    <ListContainer
      emptyMessage={emptyMessage}
      emptyStateStyle="card"
      gap="gap-6"
      items={listings}
      layout="grid"
      loading={loading}
      renderItem={(listing) => (
        <ListingCard
          key={listing.id}
          listing={listing}
          onDelete={onDelete}
          onEdit={onEdit}
          showActions={showActions}
        />
      )}
      renderSkeleton={() => <CardSkeleton />}
      skeletonCount={6}
    />
  );
}
