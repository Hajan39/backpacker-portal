import { createLazyFileRoute } from '@tanstack/react-router';
import FeedbackPage from '../components/pages/feedback-page';

export const Route = createLazyFileRoute('/feedback')({
  component: FeedbackPage,
});
