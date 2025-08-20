// Route to public profile page for community members
import { createLazyFileRoute } from '@tanstack/react-router';
import Homepage from '../components/pages/homepage';

export const Route = createLazyFileRoute('/')({
  component: () => {
    // This will be handled by the header component
    return <Homepage />;
  },
});
