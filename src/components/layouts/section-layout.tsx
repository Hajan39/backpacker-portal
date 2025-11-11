import { Outlet } from '@tanstack/react-router';
import type * as React from 'react';

/**
 * Shared layout component for marketplace and travel sections
 * Replaces duplicate layout files with identical content
 */

interface SectionLayoutProps {
  className?: string;
  children?: React.ReactNode;
}

export const SectionLayout: React.FC<SectionLayoutProps> = ({
  className = '',
  children
}) => {
  return (
    <div className={`min-h-screen bg-gray-50 ${className}`}>
      {children}
      <Outlet />
    </div>
  );
};

// Export wrapper functions for specific sections
export const MarketplaceLayout = () => <SectionLayout />;
export const TravelLayout = () => <SectionLayout />;
