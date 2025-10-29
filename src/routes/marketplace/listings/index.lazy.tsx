import { createLazyFileRoute, useNavigate } from '@tanstack/react-router'
import { useAuth } from '../../../contexts/auth/auth-context'
import { ListingsList } from '../../../components/listings/listings-list'
import { ListingFiltersComponent } from '../../../components/listings/listing-filters'
import { getActiveListings } from '../../../services/listings/listings-service'
import type { ListingWithDetails, ListingFilters } from '../../../types/listings'
import { useState, useEffect } from 'react'
import { Button } from '../../../components/ui/button'
import { Plus } from 'lucide-react'

function ListingsPage() {
    const navigate = useNavigate()
    const { currentUser } = useAuth()
    const [listings, setListings] = useState<ListingWithDetails[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [filters, setFilters] = useState<ListingFilters>({})

    const loadListings = async (currentFilters: ListingFilters) => {
        setLoading(true)
        try {
            const data = await getActiveListings({ filters: currentFilters })
            setListings(data)
        } catch (err) {
            console.error('Error loading listings:', err)
            setError(err instanceof Error ? err.message : 'Failed to load listings')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadListings(filters)
    }, [])

    const handleFiltersChange = (newFilters: ListingFilters) => {
        setFilters(newFilters)
        loadListings(newFilters)
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <h1 className="font-bold text-3xl text-gray-900 mb-2">Marketplace</h1>
                        <p className="text-gray-600">
                            Browse vehicles, gear, and equipment for sale
                        </p>
                    </div>
                    {currentUser && (
                        <Button
                            onClick={() => navigate({ to: '/me/listings/create' })}
                            className="flex items-center gap-2"
                        >
                            <Plus className="h-5 w-5" />
                            Create Listing
                        </Button>
                    )}
                </div>

                {error && (
                    <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-800">{error}</div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Filters */}
                    <div className="lg:col-span-1">
                        <ListingFiltersComponent
                            filters={filters}
                            onFiltersChange={handleFiltersChange}
                        />
                    </div>

                    {/* Listings */}
                    <div className="lg:col-span-3">
                        <ListingsList
                            listings={listings}
                            loading={loading}
                            emptyMessage="No listings found. Try adjusting your filters."
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}

export const Route = createLazyFileRoute('/marketplace/listings/')({
    component: ListingsPage,
})
