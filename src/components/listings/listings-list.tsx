import { useTranslation } from "react-i18next";
import { ListContainer } from "@/components/common/list-container";
import { CardSkeleton } from "@/components/common/list-skeletons";
import type { ListingWithDetails } from "@/types/listings";
import { ListingCard } from "./listing-card";

type ListingsListProps = {
  listings: ListingWithDetails[];
  loading: boolean;
  emptyMessage?: string;
  showActions?: boolean;
  onEdit?: (listing: ListingWithDetails) => void;
  onDelete?: (listing: ListingWithDetails) => void;
};

export function ListingsList({
  listings,
  loading,
  emptyMessage,
  showActions = false,
  onEdit,
  onDelete,
}: ListingsListProps) {
  const { t } = useTranslation();
  const defaultEmptyMessage = emptyMessage || t("common.noListingsFound");

  return (
    <ListContainer
      emptyMessage={defaultEmptyMessage}
      emptyStateStyle="card"
      gap="gap-3 sm:gap-6"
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
      skeletonCount={3}
    />
  );
}
