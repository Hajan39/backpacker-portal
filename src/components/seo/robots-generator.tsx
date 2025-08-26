import type React from 'react';

export type RobotsRule = {
  userAgent: string;
  allow?: string[];
  disallow?: string[];
  crawlDelay?: number;
};

export type RobotsGeneratorProps = {
  baseUrl: string;
  rules?: RobotsRule[];
  sitemapUrl?: string;
};

export const RobotsGenerator: React.FC<RobotsGeneratorProps> = ({
  baseUrl,
  rules = [],
  sitemapUrl = '/sitemap.xml',
}) => {
  const defaultRules: RobotsRule[] = [
    {
      userAgent: '*',
      allow: [
        '/',
        '/marketplace/jobs',
        '/marketplace/vehicles',
        '/about',
        '/contact',
        '/faq',
        '/help',
      ],
      disallow: [
        '/admin/',
        '/api/',
        '/private/',
        '/temp/',
        '/*.json$',
        '/*.xml$',
        '/search?',
        '/login',
        '/register',
        '/profile',
        '/settings',
        '/messages',
        '/my-jobs',
        '/my-vehicles',
      ],
      crawlDelay: 1,
    },
    {
      userAgent: 'Googlebot',
      allow: ['/'],
      disallow: ['/admin/', '/api/', '/private/'],
      crawlDelay: 0.5,
    },
    {
      userAgent: 'Bingbot',
      allow: ['/'],
      disallow: ['/admin/', '/api/', '/private/'],
      crawlDelay: 1,
    },
  ];

  const allRules = rules.length > 0 ? rules : defaultRules;

  const generateRobots = () => {
    let robotsContent = `# Robots.txt for ${baseUrl}\n`;
    robotsContent += `# Generated on ${new Date().toISOString()}\n\n`;

    allRules.forEach((rule, index) => {
      robotsContent += `User-agent: ${rule.userAgent}\n`;

      if (rule.allow && rule.allow.length > 0) {
        rule.allow.forEach((path) => {
          robotsContent += `Allow: ${path}\n`;
        });
      }

      if (rule.disallow && rule.disallow.length > 0) {
        rule.disallow.forEach((path) => {
          robotsContent += `Disallow: ${path}\n`;
        });
      }

      if (rule.crawlDelay) {
        robotsContent += `Crawl-delay: ${rule.crawlDelay}\n`;
      }

      if (index < allRules.length - 1) {
        robotsContent += '\n';
      }
    });

    robotsContent += `\n# Sitemap\nSitemap: ${baseUrl}${sitemapUrl}\n`;

    // Create and download robots.txt
    const blob = new Blob([robotsContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'robots.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const previewRobots = () => {
    let robotsContent = `# Robots.txt for ${baseUrl}\n`;
    robotsContent += `# Generated on ${new Date().toISOString()}\n\n`;

    allRules.forEach((rule, index) => {
      robotsContent += `User-agent: ${rule.userAgent}\n`;

      if (rule.allow && rule.allow.length > 0) {
        rule.allow.forEach((path) => {
          robotsContent += `Allow: ${path}\n`;
        });
      }

      if (rule.disallow && rule.disallow.length > 0) {
        rule.disallow.forEach((path) => {
          robotsContent += `Disallow: ${path}\n`;
        });
      }

      if (rule.crawlDelay) {
        robotsContent += `Crawl-delay: ${rule.crawlDelay}\n`;
      }

      if (index < allRules.length - 1) {
        robotsContent += '\n';
      }
    });

    robotsContent += `\n# Sitemap\nSitemap: ${baseUrl}${sitemapUrl}\n`;

    return robotsContent;
  };

  return (
    <div className="rounded-lg bg-gray-100 p-4">
      <h3 className="mb-2 font-semibold text-lg">Robots.txt Generator</h3>
      <p className="mb-4 text-gray-600 text-sm">
        Generate robots.txt for {allRules.length} user agents
      </p>

      <div className="mb-4 flex gap-2">
        <button
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          onClick={generateRobots}
          type="button"
        >
          Download Robots.txt
        </button>
      </div>

      <div className="rounded bg-white p-4">
        <h4 className="mb-2 font-medium">Preview:</h4>
        <pre className="max-h-96 overflow-auto rounded bg-gray-50 p-3 text-xs">
          {previewRobots()}
        </pre>
      </div>
    </div>
  );
};

// Helper function to create custom robots rules
export const createCustomRobotsRule = (
  userAgent: string,
  allow: string[] = [],
  disallow: string[] = [],
  crawlDelay?: number
): RobotsRule => ({
  userAgent,
  allow,
  disallow,
  crawlDelay,
});

// Common robots rules for different scenarios
export const getEcommerceRobotsRules = (): RobotsRule[] => [
  {
    userAgent: '*',
    allow: ['/', '/products', '/categories', '/search'],
    disallow: [
      '/admin/',
      '/api/',
      '/cart',
      '/checkout',
      '/account',
      '/private/',
    ],
    crawlDelay: 1,
  },
];

export const getBlogRobotsRules = (): RobotsRule[] => [
  {
    userAgent: '*',
    allow: ['/', '/blog', '/categories', '/tags', '/search'],
    disallow: ['/admin/', '/api/', '/draft/', '/private/'],
    crawlDelay: 1,
  },
];
