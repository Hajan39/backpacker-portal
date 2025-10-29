import { createLazyFileRoute } from '@tanstack/react-router'
import { useAuth } from '../../contexts/auth/auth-context'
import { ListingsList } from '../../components/listings/listings-list'
import {
  getMyListings,
  deleteListing,
} from '../../services/listings/listings-service'
import type { ListingWithDetails } from '../../types/listings'
import { useState, useEffect } from 'react'
import { Button } from '../../components/ui/button'
import { Plus } from 'lucide-react'

function MyListingsPage() {
  const navigate = Route.useNavigate()
  const { currentUser } = useAuth()
  const [listings, setListings] = useState<ListingWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadListings = async () => {
      if (!currentUser) {
        setLoading(false)
        return
      }

      try {
        const data = await getMyListings(currentUser.id)
        setListings(data)
      } catch (err) {
        console.error('Error loading listings:', err)
        setError(err instanceof Error ? err.message : 'Failed to load listings')
      } finally {
        setLoading(false)
      }
    }

    loadListings()
  }, [currentUser])

  const handleEdit = (listing: ListingWithDetails) => {
    navigate({
      to: '/me/listings/$id',
      params: { id: listing.id },
    })
  }

  const handleDelete = async (listing: ListingWithDetails) => {
    if (!window.confirm('Are you sure you want to delete this listing?')) {
      return
    }

    try {
      await deleteListing(listing.id)
      setListings((prev) => prev.filter((l) => l.id !== listing.id))
    } catch (err) {
      console.error('Error deleting listing:', err)
      alert(err instanceof Error ? err.message : 'Failed to delete listing')
    }
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="mx-auto max-w-7xl px-4">
          <p className="text-center text-gray-500">
            Please log in to view your listings
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-bold text-3xl text-gray-900 mb-2">My Listings</h1>
            <p className="text-gray-600">
              Manage your items and vehicles in the marketplace
            </p>
          </div>
          <Button
            onClick={() => navigate({ to: '/me/listings/create' })}
            className="flex items-center gap-2"
          >
            <Plus className="h-5 w-5" />
            Create Listing
          </Button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-800">{error}</div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-500">Total</div>
            <div className="text-2xl font-bold">{listings.length}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-500">In Inventory</div>
            <div className="text-2xl font-bold">
              {listings.filter((l) => l.status === 'owned').length}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-500">For Sale</div>
            <div className="text-2xl font-bold text-green-600">
              {listings.filter((l) => l.status === 'for_sale').length}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-500">Sold</div>
            <div className="text-2xl font-bold text-blue-600">
              {listings.filter((l) => l.status === 'sold').length}
            </div>
          </div>
        </div>

        <ListingsList
          listings={listings}
          loading={loading}
          emptyMessage="You don't have any listings yet. Create your first listing!"
          showActions
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </div>
    </div>
  )
}

export const Route = createLazyFileRoute('/me/listings/')({
  component: MyListingsPage,
})
