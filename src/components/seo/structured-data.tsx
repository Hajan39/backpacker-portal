import type React from "react";

// BreadcrumbList Schema.org structured data
export type BreadcrumbItem = {
  name: string;
  /** The page itself may leave it out. */
  url?: string;
};

export type BreadcrumbStructuredDataProps = {
  items: BreadcrumbItem[];
};

export const BreadcrumbStructuredData: React.FC<
  BreadcrumbStructuredDataProps
> = ({ items }) => {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return (
    <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
  );
};
