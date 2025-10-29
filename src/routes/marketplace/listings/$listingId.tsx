import { createFileRoute, useNavigate, Link } from '@tanstack/react-router'
import { useAuth } from '../../../contexts/auth/auth-context'
import { getListingWithOwner } from '../../../services/listings/listings-service'
import { useState, useEffect } from 'react'
import type { ListingWithOwner } from '../../../types/listings'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { ArrowLeft, MessageSquare, MapPin, Calendar, Package } from 'lucide-react'

function ListingDetailPage() {
    const navigate = useNavigate()
    const { currentUser } = useAuth()
    const { listingId } = Route.useParams()
    const [listing, setListing] = useState<ListingWithOwner | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const loadListing = async () => {
            try {
                const data = await getListingWithOwner(listingId)
                if (!data) {
                    setError('Listing not found')
                    return
                }
                setListing(data)
            } catch (err) {
                console.error('Error loading listing:', err)
                setError(err instanceof Error ? err.message : 'Failed to load listing')
            } finally {
                setLoading(false)
            }
        }

        loadListing()
    }, [listingId])

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 py-8 flex items-center justify-center">
                <p className="text-gray-500">Loading...</p>
            </div>
        )
    }

    if (error || !listing) {
        return (
            <div className="min-h-screen bg-gray-50 py-8">
                <div className="mx-auto max-w-4xl px-4">
                    <div className="bg-red-50 rounded-lg p-4 text-red-800">
                        {error || 'Listing not found'}
                    </div>
                </div>
            </div>
        )
    }

    const isOwner = currentUser?.id === listing.owner_id
    const isForSale = listing.status === 'for_sale'

    const handleContactSeller = () => {
        // Navigate to messages with pre-filled conversation
        navigate({
            to: '/me/messages',
            search: {
                new: true,
                recipientId: listing.owner_id,
                topicId: listing.id,
                topicType: 'listing',
            },
        })
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                {/* Back Button */}
                <Button
                    variant="ghost"
                    onClick={() => navigate({ to: '/marketplace/listings' })}
                    className="mb-4 flex items-center gap-2"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Listings
                </Button>

                {/* Main Content */}
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    {/* Images Gallery */}
                    <div className="relative">
                        {listing.photos && listing.photos.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                                <div className="aspect-video md:aspect-square bg-gray-200">
                                    <img
                                        src={listing.photos[0]}
                                        alt={listing.title}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                {listing.photos.length > 1 && (
                                    <div className="hidden md:grid grid-cols-2 gap-1">
                                        {listing.photos.slice(1, 5).map((photo, idx) => (
                                            <div key={idx} className="aspect-square bg-gray-200">
                                                <img
                                                    src={photo}
                                                    alt={`${listing.title} ${idx + 2}`}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="aspect-video bg-gray-200 flex items-center justify-center">
                                <Package className="h-16 w-16 text-gray-400" />
                            </div>
                        )}
                        {listing.sale?.is_top && (
                            <Badge className="absolute top-4 right-4 bg-yellow-500">
                                Featured
                            </Badge>
                        )}
                    </div>

                    <div className="p-6">
                        {/* Header */}
                        <div className="flex items-start justify-between mb-6">
                            <div className="flex-1">
                                <h1 className="font-bold text-3xl text-gray-900 mb-3">
                                    {listing.title}
                                </h1>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant="outline" className="capitalize">
                                        {listing.category.replace('_', ' ')}
                                    </Badge>
                                    {listing.condition && (
                                        <Badge variant="secondary" className="capitalize">
                                            {listing.condition}
                                        </Badge>
                                    )}
                                    <Badge
                                        variant={isForSale ? 'default' : 'secondary'}
                                        className="capitalize"
                                    >
                                        {listing.status?.replaceAll('_', ' ') ?? ''}
                                    </Badge>
                                </div>
                            </div>
                            {isOwner && (
                                <Button
                                    onClick={() =>
                                        navigate({
                                            to: '/me/listings/$id',
                                            params: { id: listing.id },
                                        })
                                    }
                                >
                                    Edit
                                </Button>
                            )}
                        </div>

                        {/* Price */}
                        {isForSale && listing.sale && (
                            <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                                <div className="text-4xl font-bold text-blue-600">
                                    {listing.sale.price.toLocaleString()} {listing.sale.currency}
                                </div>
                            </div>
                        )}

                        {/* Location */}
                        {listing.primary_location && (
                            <div className="mb-6 flex items-start gap-2">
                                <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
                                <div>
                                    <h3 className="font-semibold text-lg mb-1">Location</h3>
                                    <p className="text-gray-700">
                                        {listing.primary_location.city}
                                        {listing.primary_location.country &&
                                            `, ${listing.primary_location.country}`}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Vehicle Details */}
                        {listing.category === 'vehicle' && listing.vehicle_details && (
                            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                                <h3 className="font-semibold text-lg mb-3">Vehicle Details</h3>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    <div>
                                        <span className="text-sm text-gray-500">Make</span>
                                        <p className="font-medium">{listing.vehicle_details.make}</p>
                                    </div>
                                    <div>
                                        <span className="text-sm text-gray-500">Model</span>
                                        <p className="font-medium">{listing.vehicle_details.model}</p>
                                    </div>
                                    <div>
                                        <span className="text-sm text-gray-500">Year</span>
                                        <p className="font-medium">{listing.vehicle_details.year}</p>
                                    </div>
                                    {listing.vehicle_details.mileage_km && (
                                        <div>
                                            <span className="text-sm text-gray-500">Mileage</span>
                                            <p className="font-medium">
                                                {listing.vehicle_details.mileage_km.toLocaleString()} km
                                            </p>
                                        </div>
                                    )}
                                    {listing.vehicle_details.vin && (
                                        <div>
                                            <span className="text-sm text-gray-500">VIN</span>
                                            <p className="font-medium text-xs">
                                                {listing.vehicle_details.vin}
                                            </p>
                                        </div>
                                    )}
                                    {listing.vehicle_details.inspection_valid_until && (
                                        <div>
                                            <span className="text-sm text-gray-500">
                                                Inspection Valid
                                            </span>
                                            <p className="font-medium">
                                                {new Date(
                                                    listing.vehicle_details.inspection_valid_until,
                                                ).toLocaleDateString('cs-CZ')}
                                            </p>
                                        </div>
                                    )}
                                </div>
                                {listing.vehicle_details.equipment &&
                                    listing.vehicle_details.equipment.length > 0 && (
                                        <div className="mt-4">
                                            <span className="text-sm text-gray-500">Equipment</span>
                                            <div className="flex flex-wrap gap-2 mt-2">
                                                {listing.vehicle_details.equipment.map((item, idx) => (
                                                    <Badge key={idx} variant="secondary">
                                                        {item}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                {listing.vehicle_details.inspection_notes && (
                                    <div className="mt-4">
                                        <span className="text-sm text-gray-500">
                                            Inspection Notes
                                        </span>
                                        <p className="text-gray-700 mt-1">
                                            {listing.vehicle_details.inspection_notes}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Description */}
                        <div className="mb-6">
                            <h3 className="font-semibold text-lg mb-2">Description</h3>
                            <p className="text-gray-700 whitespace-pre-wrap">
                                {listing.description}
                            </p>
                        </div>

                        {/* Created date */}
                        <div className="flex items-center gap-1 text-sm text-gray-400 mb-6">
                            <Calendar className="h-4 w-4" />
                            <span>
                                Listed on{' '}
                                {new Date(listing.created_at || '').toLocaleDateString('cs-CZ')}
                            </span>
                        </div>

                        {/* Seller Info & Actions */}
                        <div className="border-t pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="font-semibold text-lg mb-2">Seller</h3>
                                    <Link
                                        to="/users/$uid"
                                        params={{ uid: listing.owner_id }}
                                        className="text-blue-600 hover:underline font-medium"
                                    >
                                        {listing.owner.name}
                                    </Link>
                                </div>
                                {!isOwner && currentUser && isForSale && (
                                    <Button
                                        onClick={handleContactSeller}
                                        className="flex items-center gap-2"
                                    >
                                        <MessageSquare className="h-4 w-4" />
                                        Contact Seller
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export const Route = createFileRoute('/marketplace/listings/$listingId')({
    component: ListingDetailPage,
})
