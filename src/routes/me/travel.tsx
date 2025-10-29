import { createFileRoute } from '@tanstack/react-router'
import MyTravelPlansPage from '@components/pages/travel/my-travel-plans-page'

export const Route = createFileRoute('/me/travel')({
    component: MyTravelPlansPage,
})

