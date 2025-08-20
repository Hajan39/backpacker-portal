import { useLocation } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

/**
 * Component that automatically scrolls to top when page changes
 */
const ScrollToTop: React.FC = () => {
  const location = useLocation();
  const prevPathRef = useRef<string>('');

  useEffect(() => {
    // Check if path has changed
    if (prevPathRef.current !== location.pathname) {
      // Scroll to top of page when location changes
      window.scrollTo({
        top: 0,
        behavior: 'smooth', // Smooth scroll
      });
    }
    // Update previous path
    prevPathRef.current = location.pathname;
  }, [location.pathname]);

  return null; // This component doesn't render anything
};

export default ScrollToTop;
