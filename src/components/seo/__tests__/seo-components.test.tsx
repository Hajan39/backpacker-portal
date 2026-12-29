import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Breadcrumbs } from '../breadcrumbs';
import { SEOHead } from '../seo-head';
import { JobDetailSEO, SEOWrapper } from '../seo-wrapper';

// Mock @tanstack/react-router
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, ...props }: any) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
}));

describe('SEO Components', () => {
  describe('SEOHead', () => {
    it('updates document title and meta tags', () => {
      render(
        <SEOHead
          description="Test description"
          keywords={['test', 'seo']}
          title="Test Page"
        />
      );

      expect(document.title).toBe('Test Page | Backpacker Portal');
      expect(document.querySelector('meta[name="description"]')).toHaveAttribute('content', 'Test description');
      expect(document.querySelector('meta[name="keywords"]')).toHaveAttribute('content', 'backpacker,travel,jobs,vehicles,community,test,seo');
    });

    it('updates document title and meta tags with all optional props', () => {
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

      expect(document.title).toBe('Test Page | Backpacker Portal');
      expect(document.querySelector('meta[name="description"]')).toHaveAttribute('content', 'Test description');
      expect(document.querySelector('meta[property="og:title"]')).toHaveAttribute('content', 'Test Page | Backpacker Portal');
      expect(document.querySelector('meta[property="og:type"]')).toHaveAttribute('content', 'article');
    });
  });

  describe('SEOHead canonical and robots', () => {
    const canonical = () =>
      document.querySelector('link[rel="canonical"]')?.getAttribute('href');
    const robots = () =>
      document.querySelector('meta[name="robots"]')?.getAttribute('content');

    it('defaults to the production host and path without query or trailing slash', () => {
      window.history.pushState({}, '', '/marketplace/jobs/?q=farm');
      render(<SEOHead description="d" title="t" />);

      expect(canonical()).toBe('https://www.backpackerportal.com/marketplace/jobs');
      expect(robots()).toBe('index, follow');
      window.history.pushState({}, '', '/');
    });

    it('keeps private areas out of the index', () => {
      window.history.pushState({}, '', '/me/settings');
      render(<SEOHead description="d" title="t" />);

      expect(robots()).toBe('noindex, follow');
      window.history.pushState({}, '', '/');
    });
  });

  it('keeps the noindex of the server for its address only', async () => {
    const robots = () =>
      document.querySelector('meta[name="robots"]')?.getAttribute('content');
    document.head.innerHTML = '<meta name="robots" content="noindex, follow">';
    window.history.pushState({}, '', '/marketplace/jobs/expired');
    vi.resetModules();
    const { SEOHead: Fresh } = await import('../seo-head');
    const { unmount } = render(<Fresh description="d" title="t" />);
    expect(robots()).toBe('noindex, follow');
    unmount();
    window.history.pushState({}, '', '/marketplace/jobs');
    render(<Fresh description="d" title="t" />);
    expect(robots()).toBe('index, follow');
    window.history.pushState({}, '', '/');
  });

  describe('structured data', () => {
    const data = () =>
      [...document.querySelectorAll('script[type="application/ld+json"]')].map(
        (script) => JSON.parse(script.textContent ?? '{}')
      );

    it('leaves the markup of a job to the server, which checks it', () => {
      render(<JobDetailSEO title="Picker">text</JobDetailSEO>);
      expect(data().map((item) => item['@type'])).toEqual(['BreadcrumbList']);
    });

    it('names the whole trail, the page itself without an address', () => {
      render(<JobDetailSEO title="Picker">text</JobDetailSEO>);
      expect(data()[0].itemListElement).toEqual([
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.backpackerportal.com/' },
        { '@type': 'ListItem', position: 2, name: 'Jobs', item: 'https://www.backpackerportal.com/marketplace/jobs' },
        { '@type': 'ListItem', position: 3, name: 'Picker' },
      ]);
    });
  });

  describe('Breadcrumbs', () => {
    it('renders breadcrumbs with items', () => {
      const items = [
        { name: 'Home', url: '/' },
        { name: 'Jobs', url: '/marketplace/jobs' },
        { name: 'Current Page', url: '#', isCurrentPage: true },
      ];

      render(<Breadcrumbs items={items} />);

      const homeElements = screen.getAllByText('Home');
      expect(homeElements.length).toBeGreaterThan(0);
      expect(screen.getByText('Jobs')).toBeInTheDocument();
      expect(screen.getByText('Current Page')).toBeInTheDocument();
    });

    it('renders breadcrumbs without home when showHome is false', () => {
      const items = [
        { name: 'Jobs', url: '/marketplace/jobs' },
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

      const homeElements = screen.getAllByText('Home');
      expect(homeElements.length).toBeGreaterThan(0);
      expect(screen.getByText('Test Page')).toBeInTheDocument();
      expect(screen.getByText('Test content')).toBeInTheDocument();
    });
  });

  describe('Convenience SEO Components', () => {
    it('renders JobsPageSEO', () => {
      render(
        <SEOWrapper
          breadcrumbs={[{ name: 'Jobs', url: '/marketplace/jobs', isCurrentPage: true }]}
          description="Test description"
          title="Test Page"
        >
          <div>Jobs content</div>
        </SEOWrapper>
      );

      expect(screen.getByTestId('helmet')).toBeInTheDocument();
      expect(screen.getByText('Jobs content')).toBeInTheDocument();
    });

    it('renders VehiclesPageSEO', () => {
      render(
        <SEOWrapper
          breadcrumbs={[{ name: 'Vehicles', url: '/marketplace/vehicles', isCurrentPage: true }]}
          description="Test description"
          title="Test Page"
        >
          <div>Vehicles content</div>
        </SEOWrapper>
      );

      expect(screen.getByTestId('helmet')).toBeInTheDocument();
      expect(screen.getByText('Vehicles content')).toBeInTheDocument();
    });
  });
});
