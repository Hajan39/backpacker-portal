import { Link } from '@tanstack/react-router'
import type { ListingWithDetails } from '../../types/listings'
import { Badge } from '../ui/badge'
import { MapPin, Calendar, Eye } from 'lucide-react'

interface ListingCardProps {
    listing: ListingWithDetails
    showActions?: boolean
    onEdit?: (listing: ListingWithDetails) => void
    onDelete?: (listing: ListingWithDetails) => void
}

export function ListingCard({
    listing,
    showActions = false,
    onEdit,
    onDelete,
}: ListingCardProps) {
    const primaryImage = listing.photos?.[0]
    const hasImages = listing.photos && listing.photos.length > 0
    const location = listing.primary_location
    const sale = listing.sale

    return (
        <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow overflow-hidden">
            {/* Image */}
            <Link
                to="/marketplace/listings/$listingId"
                params={{ listingId: listing.id }}
                className="block"
            >
                <div className="aspect-video bg-gray-200 relative">
                    {hasImages ? (
                        <img
                            src={primaryImage}
                            alt={listing.title}
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                            No image
                        </div>
                    )}
                    {sale?.is_top && (
                        <Badge className="absolute top-2 right-2 bg-yellow-500">Featured</Badge>
                    )}
                </div>
            </Link>

            {/* Content */}
            <div className="p-4">
                {/* Header */}
                <Link
                    to="/marketplace/listings/$listingId"
                    params={{ listingId: listing.id }}
                    className="block mb-2"
                >
                    <h3 className="font-semibold text-lg text-gray-900 hover:text-blue-600 line-clamp-1">
                        {listing.title}
                    </h3>
                </Link>

                {/* Category & Condition */}
                <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="capitalize">
                        {listing.category.replace('_', ' ')}
                    </Badge>
                    {listing.condition && (
                        <Badge variant="secondary" className="capitalize">
                            {listing.condition}
                        </Badge>
                    )}
                </div>

                {/* Vehicle Details */}
                {listing.category === 'vehicle' && listing.vehicle_details && (
                    <div className="text-sm text-gray-600 mb-2">
                        {listing.vehicle_details.make} {listing.vehicle_details.model} •{' '}
                        {listing.vehicle_details.year}
                        {listing.vehicle_details.mileage_km && (
                            <> • {listing.vehicle_details.mileage_km.toLocaleString()} km</>
                        )}
                    </div>
                )}

                {/* Description */}
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {listing.description}
                </p>

                {/* Footer */}
                <div className="flex items-center justify-between pt-3 border-t">
                    <div>
                        {sale && listing.status === 'for_sale' && (
                            <div className="font-bold text-xl text-blue-600">
                                {sale.price.toLocaleString()} {sale.currency}
                            </div>
                        )}
                        {listing.status === 'owned' && (
                            <Badge variant="secondary">In Inventory</Badge>
                        )}
                        {listing.status === 'pending_transfer' && (
                            <Badge variant="outline">Pending Transfer</Badge>
                        )}
                        {listing.status === 'sold' && <Badge>Sold</Badge>}
                    </div>

                    {location && (
                        <div className="flex items-center gap-1 text-sm text-gray-500">
                            <MapPin className="h-4 w-4" />
                            <span>
                                {location.city}
                                {location.country && `, ${location.country}`}
                            </span>
                        </div>
                    )}
                </div>

                {/* Created date */}
                <div className="flex items-center gap-1 text-xs text-gray-400 mt-2">
                    <Calendar className="h-3 w-3" />
                    <span>
                        {new Date(listing.created_at || '').toLocaleDateString('cs-CZ')}
                    </span>
                </div>

                {/* Actions */}
                {showActions && (
                    <div className="flex gap-2 mt-3 pt-3 border-t">
                        <button
                            type="button"
                            onClick={() => onEdit?.(listing)}
                            className="flex-1 px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 rounded hover:bg-blue-100 transition-colors"
                        >
                            Edit
                        </button>
                        <Link
                            to="/marketplace/listings/$listingId"
                            params={{ listingId: listing.id }}
                            className="flex-1 px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200 transition-colors text-center"
                        >
                            <Eye className="h-4 w-4 inline mr-1" />
                            View
                        </Link>
                        <button
                            type="button"
                            onClick={() => onDelete?.(listing)}
                            className="px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 rounded hover:bg-red-100 transition-colors"
                        >
                            Delete
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}
