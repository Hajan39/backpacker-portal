import { createLazyFileRoute } from '@tanstack/react-router'
import CreateJobPage from '@components/pages/marketplace/create-job-page'

export const Route = createLazyFileRoute('/me/jobs/create')({
    component: CreateJobPage,
})

