import FeedbackPage from '@/pages/feedback/feedback-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/feedback')({
  component: FeedbackPage,
});
