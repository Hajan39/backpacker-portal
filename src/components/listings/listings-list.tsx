import type { ListingWithDetails } from '../../types/listings'
import { ListingCard } from './listing-card'
import { ListContainer } from '../common/list-container'
import { CardSkeleton } from '../common/list-skeletons'

interface ListingsListProps {
    listings: ListingWithDetails[]
    loading: boolean
    emptyMessage?: string
    showActions?: boolean
    onEdit?: (listing: ListingWithDetails) => void
    onDelete?: (listing: ListingWithDetails) => void
}

export function ListingsList({
    listings,
    loading,
    emptyMessage = 'No listings found.',
    showActions = false,
    onEdit,
    onDelete,
}: ListingsListProps) {
    return (
        <ListContainer
            items={listings}
            loading={loading}
            emptyMessage={emptyMessage}
            emptyStateStyle="card"
            layout="grid"
            gap="gap-6"
            skeletonCount={6}
            renderSkeleton={() => <CardSkeleton />}
            renderItem={(listing) => (
                <ListingCard
                    key={listing.id}
                    listing={listing}
                    showActions={showActions}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            )}
        />
    )
}
