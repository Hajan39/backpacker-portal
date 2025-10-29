import type { ListingWithDetails } from '../../types/listings'
import { ListingCard } from './listing-card'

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
    if (loading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                    <div
                        key={i}
                        className="bg-white rounded-lg shadow overflow-hidden animate-pulse"
                    >
                        <div className="aspect-video bg-gray-200" />
                        <div className="p-4 space-y-3">
                            <div className="h-6 bg-gray-200 rounded w-3/4" />
                            <div className="h-4 bg-gray-200 rounded w-1/2" />
                            <div className="h-16 bg-gray-200 rounded" />
                            <div className="h-8 bg-gray-200 rounded w-1/3" />
                        </div>
                    </div>
                ))}
            </div>
        )
    }

    if (listings.length === 0) {
        return (
            <div className="bg-white rounded-lg shadow p-12 text-center">
                <p className="text-gray-500 text-lg">{emptyMessage}</p>
            </div>
        )
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((listing) => (
                <ListingCard
                    key={listing.id}
                    listing={listing}
                    showActions={showActions}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            ))}
        </div>
    )
}
