// Route to public profile page for community members

import Homepage from '@pages/homepage';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/')({
  component: () => {
    // This will be handled by the header component
    return <Homepage />;
  },
});
