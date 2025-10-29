import { createFileRoute } from '@tanstack/react-router'
import EditTravelPlanPage from '@/components/pages/travel/edit-travel-plan-page'
export const Route = createFileRoute('/me/travel/$id')({
    component: EditTravelPlanPage,
})

