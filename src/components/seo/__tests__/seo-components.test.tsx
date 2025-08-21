import { render, screen } from '@testing-library/react';
// Mock react-helmet-async
import { describe, expect, it, vi } from 'vitest';
import { Breadcrumbs } from '../breadcrumbs';
import { SEOHead } from '../seo-head';
import { SEOWrapper } from '../seo-wrapper';
import {
  JobStructuredData,
  OrganizationStructuredData,
} from '../structured-data';

vi.mock('react-helmet-async', () => ({
  Helmet: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="helmet">{children}</div>
  ),
}));

describe('SEO Components', () => {
  describe('SEOHead', () => {
    it('renders with basic props', () => {
      render(
        <SEOHead
          description="Test description"
          keywords={['test', 'seo']}
          title="Test Page"
        />
      );

      expect(screen.getByTestId('helmet')).toBeInTheDocument();
    });

    it('renders with all optional props', () => {
      render(
        <SEOHead
          author="Test Author"
          canonicalUrl="https://example.com/test"
          description="Test description"
          keywords={['test', 'seo']}
          modifiedTime="2024-01-02"
          noFollow={false}
          noIndex={false}
          ogImage="/test-image.jpg"
          ogType="article"
          publishedTime="2024-01-01"
          section="Test Section"
          tags={['tag1', 'tag2']}
          title="Test Page"
        />
      );

      expect(screen.getByTestId('helmet')).toBeInTheDocument();
    });
  });

  describe('OrganizationStructuredData', () => {
    it('renders organization schema', () => {
      render(<OrganizationStructuredData />);
      expect(screen.getByTestId('helmet')).toBeInTheDocument();
    });
  });

  describe('JobStructuredData', () => {
    it('renders job posting schema', () => {
      const jobData = {
        title: 'Test Job',
        description: 'Test job description',
        companyName: 'Test Company',
        location: 'Test Location',
        datePosted: '2024-01-01',
      };

      render(<JobStructuredData {...jobData} />);
      expect(screen.getByTestId('helmet')).toBeInTheDocument();
    });
  });

  describe('Breadcrumbs', () => {
    it('renders breadcrumbs with items', () => {
      const items = [
        { name: 'Home', url: '/' },
        { name: 'Jobs', url: '/jobs' },
        { name: 'Current Page', url: '#', isCurrentPage: true },
      ];

      render(<Breadcrumbs items={items} />);

      expect(screen.getByText('Home')).toBeInTheDocument();
      expect(screen.getByText('Jobs')).toBeInTheDocument();
      expect(screen.getByText('Current Page')).toBeInTheDocument();
    });

    it('renders breadcrumbs without home when showHome is false', () => {
      const items = [
        { name: 'Jobs', url: '/jobs' },
        { name: 'Current Page', url: '#', isCurrentPage: true },
      ];

      render(<Breadcrumbs items={items} showHome={false} />);

      expect(screen.queryByText('Home')).not.toBeInTheDocument();
      expect(screen.getByText('Jobs')).toBeInTheDocument();
      expect(screen.getByText('Current Page')).toBeInTheDocument();
    });
  });

  describe('SEOWrapper', () => {
    it('renders with basic props', () => {
      render(
        <SEOWrapper description="Test description" title="Test Page">
          <div>Test content</div>
        </SEOWrapper>
      );

      expect(screen.getByTestId('helmet')).toBeInTheDocument();
      expect(screen.getByText('Test content')).toBeInTheDocument();
    });

    it('renders with breadcrumbs', () => {
      const breadcrumbs = [
        { name: 'Home', url: '/' },
        { name: 'Test Page', url: '#', isCurrentPage: true },
      ];

      render(
        <SEOWrapper
          breadcrumbs={breadcrumbs}
          description="Test description"
          title="Test Page"
        >
          <div>Test content</div>
        </SEOWrapper>
      );

      expect(screen.getByText('Home')).toBeInTheDocument();
      expect(screen.getByText('Test Page')).toBeInTheDocument();
      expect(screen.getByText('Test content')).toBeInTheDocument();
    });
  });

  describe('Convenience SEO Components', () => {
    it('renders JobsPageSEO', () => {
      const { JobsPageSEO } = require('../seo-wrapper');

      render(
        <JobsPageSEO>
          <div>Jobs content</div>
        </JobsPageSEO>
      );

      expect(screen.getByTestId('helmet')).toBeInTheDocument();
      expect(screen.getByText('Jobs content')).toBeInTheDocument();
    });

    it('renders VehiclesPageSEO', () => {
      const { VehiclesPageSEO } = require('../seo-wrapper');

      render(
        <VehiclesPageSEO>
          <div>Vehicles content</div>
        </VehiclesPageSEO>
      );

      expect(screen.getByTestId('helmet')).toBeInTheDocument();
      expect(screen.getByText('Vehicles content')).toBeInTheDocument();
    });
  });
});
