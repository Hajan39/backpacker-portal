import type React from 'react';
import { Helmet } from 'react-helmet-async';

export type SEOHeadProps = {
  title: string;
  description: string;
  keywords?: string[];
  ogImage?: string;
  canonicalUrl?: string;
  structuredData?: object;
  ogType?: 'website' | 'article' | 'job_posting' | 'vehicle';
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  tags?: string[];
  noIndex?: boolean;
  noFollow?: boolean;
};

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description,
  keywords = [],
  ogImage = '/images/backpacker.webp',
  canonicalUrl,
  structuredData,
  ogType = 'website',
  author,
  publishedTime,
  modifiedTime,
  section,
  tags = [],
  noIndex = false,
  noFollow = false,
}) => {
  const MAX_DESCRIPTION_LENGTH = 160;
  const DESCRIPTION_TRUNCATE_LENGTH = 157;

  const fullTitle = `${title} | Backpacker Portal`;
  const fullDescription =
    description.length > MAX_DESCRIPTION_LENGTH
      ? `${description.substring(0, DESCRIPTION_TRUNCATE_LENGTH)}...`
      : description;
  const fullKeywords = [
    'backpacker',
    'travel',
    'jobs',
    'vehicles',
    'community',
    ...keywords,
  ].join(', ');

  const ogImageUrl = ogImage.startsWith('http')
    ? ogImage
    : `https://backpackerportal.com${ogImage}`;

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{fullTitle}</title>
      <meta content={fullDescription} name="description" />
      <meta content={fullKeywords} name="keywords" />
      <meta content={author || 'Backpacker Portal'} name="author" />
      <meta
        content={`${noIndex ? 'noindex' : 'index'}, ${noFollow ? 'nofollow' : 'follow'}`}
        name="robots"
      />

      {/* Canonical URL */}
      {canonicalUrl && <link href={canonicalUrl} rel="canonical" />}

      {/* Open Graph Meta Tags */}
      <meta content={fullTitle} property="og:title" />
      <meta content={fullDescription} property="og:description" />
      <meta content={ogType} property="og:type" />
      <meta content={ogImageUrl} property="og:image" />
      <meta content="1200" property="og:image:width" />
      <meta content="630" property="og:image:height" />
      <meta content={title} property="og:image:alt" />
      <meta content={canonicalUrl || window.location.href} property="og:url" />
      <meta content="Backpacker Portal" property="og:site_name" />
      <meta content="en_US" property="og:locale" />

      {/* Twitter Card Meta Tags */}
      <meta content="summary_large_image" name="twitter:card" />
      <meta content={fullTitle} name="twitter:title" />
      <meta content={fullDescription} name="twitter:description" />
      <meta content={ogImageUrl} name="twitter:image" />
      <meta content={title} name="twitter:image:alt" />
      <meta content="@backpackerportal" name="twitter:site" />

      {/* Article specific meta tags */}
      {ogType === 'article' && (
        <>
          {author && <meta content={author} property="article:author" />}
          {publishedTime && (
            <meta content={publishedTime} property="article:published_time" />
          )}
          {modifiedTime && (
            <meta content={modifiedTime} property="article:modified_time" />
          )}
          {section && <meta content={section} property="article:section" />}
          {tags.map((tag) => (
            <meta content={tag} key={tag} property="article:tag" />
          ))}
        </>
      )}

      {/* Structured Data */}
      {structuredData && (
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
      )}

      {/* Additional SEO Meta Tags */}
      <meta content="width=device-width, initial-scale=1.0" name="viewport" />
      <meta content="#0f766e" name="theme-color" />
      <meta content="#0f766e" name="msapplication-TileColor" />

      {/* Preconnect to external domains for performance */}
      <link href="https://fonts.googleapis.com" rel="preconnect" />
      <link
        crossOrigin="anonymous"
        href="https://fonts.gstatic.com"
        rel="preconnect"
      />
      <link href="https://firebaseapp.com" rel="preconnect" />

      {/* Favicon and app icons */}
      <link href="/favicon.png" rel="icon" sizes="32x32" type="image/png" />
      <link href="/favicon.png" rel="icon" sizes="16x16" type="image/png" />
      <link href="/favicon.png" rel="apple-touch-icon" sizes="180x180" />
    </Helmet>
  );
};
