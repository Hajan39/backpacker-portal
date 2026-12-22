import type React from "react";
import { RobotsGenerator } from "./robots-generator";
import { getDefaultSitemapUrls, SitemapGenerator } from "./sitemap-generator";

export type SEOAdminPanelProps = {
  baseUrl?: string;
  className?: string;
};

export const SEOAdminPanel: React.FC<SEOAdminPanelProps> = ({
  baseUrl = "https://www.backpackerportal.com",
  className = "",
}) => {
  const defaultUrls = getDefaultSitemapUrls();

  return (
    <div className={`rounded-lg bg-white p-6 shadow-lg ${className}`}>
      <h2 className="mb-6 font-bold text-2xl text-gray-900">SEO Admin Panel</h2>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Sitemap Generator */}
        <div className="rounded-lg border border-gray-200 p-4">
          <h3 className="mb-4 font-semibold text-gray-800 text-lg">
            Sitemap Generator
          </h3>
          <SitemapGenerator baseUrl={baseUrl} urls={defaultUrls} />
        </div>

        {/* Robots.txt Generator */}
        <div className="rounded-lg border border-gray-200 p-4">
          <h3 className="mb-4 font-semibold text-gray-800 text-lg">
            Robots.txt Generator
          </h3>
          <RobotsGenerator baseUrl={baseUrl} sitemapUrl="/sitemap.xml" />
        </div>
      </div>

      {/* SEO Status Overview */}
      <div className="mt-8 rounded-lg border border-gray-200 p-4">
        <h3 className="mb-4 font-semibold text-gray-800 text-lg">
          SEO Status Overview
        </h3>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg bg-green-50 p-4">
            <div className="font-bold text-2xl text-green-600">
              {defaultUrls.length}
            </div>
            <div className="text-green-700 text-sm">URLs in Sitemap</div>
          </div>

          <div className="rounded-lg bg-blue-50 p-4">
            <div className="font-bold text-2xl text-blue-600">3</div>
            <div className="text-blue-700 text-sm">
              User Agents in Robots.txt
            </div>
          </div>

          <div className="rounded-lg bg-purple-50 p-4">
            <div className="font-bold text-2xl text-purple-600">5</div>
            <div className="text-purple-700 text-sm">Structured Data Types</div>
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-gray-50 p-4">
          <h4 className="mb-2 font-medium text-gray-800">Next Steps:</h4>
          <ul className="list-inside list-disc text-gray-600 text-sm">
            <li>Submit sitemap to Google Search Console</li>
            <li>Verify robots.txt in search engines</li>
            <li>Monitor Core Web Vitals</li>
            <li>Set up Google Analytics 4</li>
            <li>Configure Google Tag Manager</li>
          </ul>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          onClick={() =>
            window.open("https://search.google.com/search-console", "_blank")
          }
          type="button"
        >
          Google Search Console
        </button>

        <button
          className="rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
          onClick={() => window.open("https://analytics.google.com/", "_blank")}
          type="button"
        >
          Google Analytics
        </button>

        <button
          className="rounded bg-orange-600 px-4 py-2 text-white hover:bg-orange-700"
          onClick={() => window.open("https://pagespeed.web.dev/", "_blank")}
          type="button"
        >
          PageSpeed Insights
        </button>

        <button
          className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
          onClick={() => window.open("https://validator.w3.org/", "_blank")}
          type="button"
        >
          W3C Validator
        </button>
      </div>
    </div>
  );
};
