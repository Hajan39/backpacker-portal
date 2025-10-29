import type React from 'react';

export type SitemapUrl = {
  loc: string;
  lastmod?: string;
  changefreq?:
  | 'always'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'never';
  priority?: number;
};

export type SitemapGeneratorProps = {
  baseUrl: string;
  urls: SitemapUrl[];
};

export const SitemapGenerator: React.FC<SitemapGeneratorProps> = ({
  baseUrl,
  urls,
}) => {
  const generateSitemap = () => {
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
        .map(
          (url) => `	<url>
		<loc>${baseUrl}${url.loc}</loc>
		${url.lastmod ? `<lastmod>${url.lastmod}</lastmod>` : ''}
		${url.changefreq ? `<changefreq>${url.changefreq}</changefreq>` : ''}
		${url.priority ? `<priority>${url.priority}</priority>` : ''}
	</url>`
        )
        .join('\n')}
</urlset>`;

    // Create and download sitemap
    const blob = new Blob([sitemap], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-lg bg-gray-100 p-4">
      <h3 className="mb-2 font-semibold text-lg">Sitemap Generator</h3>
      <p className="mb-4 text-gray-600 text-sm">
        Generate sitemap.xml for {urls.length} URLs
      </p>
      <button
        className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        onClick={generateSitemap}
        type="button"
      >
        Download Sitemap.xml
      </button>
    </div>
  );
};

// Predefined sitemap URLs for Backpacker Portal
export const getDefaultSitemapUrls = (): SitemapUrl[] => [
  // Main pages
  { loc: '/', changefreq: 'daily', priority: 1.0 },
  { loc: '/marketplace/jobs', changefreq: 'hourly', priority: 0.9 },
  { loc: '/marketplace/vehicles', changefreq: 'hourly', priority: 0.9 },
  { loc: '/about', changefreq: 'monthly', priority: 0.7 },
  { loc: '/contact', changefreq: 'monthly', priority: 0.7 },
  { loc: '/faq', changefreq: 'monthly', priority: 0.6 },
  { loc: '/help', changefreq: 'monthly', priority: 0.6 },
  { loc: '/feedback', changefreq: 'weekly', priority: 0.5 },

  // Legal pages
  { loc: '/privacy-policy', changefreq: 'yearly', priority: 0.3 },
  { loc: '/terms-of-service', changefreq: 'yearly', priority: 0.3 },
  { loc: '/cookies', changefreq: 'yearly', priority: 0.3 },

  // Auth pages
  { loc: '/login', changefreq: 'monthly', priority: 0.4 },
  { loc: '/register', changefreq: 'monthly', priority: 0.4 },

  // Dynamic content (these would be generated from database)
  // Jobs
  { loc: '/marketplace/jobs/create', changefreq: 'weekly', priority: 0.8 },
  { loc: '/marketplace/jobs/my', changefreq: 'daily', priority: 0.7 },

  // Vehicles
  { loc: '/marketplace/vehicles/create', changefreq: 'weekly', priority: 0.8 },
  { loc: '/marketplace/vehicles/my', changefreq: 'daily', priority: 0.7 },

  // Community
  { loc: '/community', changefreq: 'daily', priority: 0.8 },
  { loc: '/travel', changefreq: 'weekly', priority: 0.7 },
  { loc: '/messages', changefreq: 'daily', priority: 0.6 },
];

// Function to generate sitemap for specific content types
export const generateJobsSitemap = (
  jobs: Array<{ id: string; updatedAt: string }>
): SitemapUrl[] => {
  return jobs.map((job) => ({
    loc: `/marketplace/jobs/${job.id}`,
    lastmod: job.updatedAt,
    changefreq: 'weekly',
    priority: 0.8,
  }));
};

export const generateVehiclesSitemap = (
  vehicles: Array<{ id: string; updatedAt: string }>
): SitemapUrl[] => {
  return vehicles.map((vehicle) => ({
    loc: `/marketplace/vehicles/${vehicle.id}`,
    lastmod: vehicle.updatedAt,
    changefreq: 'weekly',
    priority: 0.8,
  }));
};

export const generateUsersSitemap = (
  users: Array<{ id: string; updatedAt: string }>
): SitemapUrl[] => {
  return users.map((user) => ({
    loc: `/user/${user.id}`,
    lastmod: user.updatedAt,
    changefreq: 'monthly',
    priority: 0.6,
  }));
};
