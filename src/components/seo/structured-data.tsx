import type React from "react";

// Organization Schema.org structured data
export const OrganizationStructuredData: React.FC = () => {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Backpacker Portal",
    url: "https://www.backpackerportal.com",
    logo: "https://www.backpackerportal.com/favicon.png",
    description:
      "Platform for travelers - jobs, vehicle buying and selling, community",
    foundingDate: "2024",
    sameAs: [
      "https://twitter.com/backpackerportal",
      "https://facebook.com/backpackerportal",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: "info@backpackerportal.com",
    },
    address: {
      "@type": "PostalAddress",
      addressCountry: "CZ",
    },
  };

  return (
    <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
  );
};

// Maps our internal duration/employment type values to Google's accepted values.
// See: https://developers.google.com/search/docs/appearance/structured-data/job-posting
const EMPLOYMENT_TYPE_MAP: Record<string, string> = {
  FULL_TIME: "FULL_TIME",
  PART_TIME: "PART_TIME",
  permanent: "FULL_TIME",
  seasonal: "TEMPORARY",
  contract: "CONTRACTOR",
  volunteer: "VOLUNTEER",
  CONTRACTOR: "CONTRACTOR",
  TEMPORARY: "TEMPORARY",
  VOLUNTEER: "VOLUNTEER",
  INTERN: "INTERN",
};

// Maps salary frequency to Google's QuantitativeValue unitText.
const SALARY_UNIT_MAP: Record<string, string> = {
  hourly: "HOUR",
  daily: "DAY",
  weekly: "WEEK",
  monthly: "MONTH",
  yearly: "YEAR",
  annual: "YEAR",
};

// Job Posting Schema.org structured data
export type JobStructuredDataProps = {
  title: string;
  description: string;
  companyName: string;
  location: string;
  salaryAmount?: number;
  salaryCurrency?: string;
  salaryFrequency?: string;
  employmentType?: string;
  datePosted: string;
  validThrough?: string;
  jobLocationType?: "TELECOMMUTE" | "ONSITE" | "HYBRID";
  applicantLocationRequirements?: string;
};

export const JobStructuredData: React.FC<JobStructuredDataProps> = ({
  title,
  description,
  companyName,
  location,
  salaryAmount,
  salaryCurrency = "USD",
  salaryFrequency = "yearly",
  employmentType = "FULL_TIME",
  datePosted,
  validThrough,
  jobLocationType = "ONSITE",
  applicantLocationRequirements,
}) => {
  const mappedEmploymentType =
    EMPLOYMENT_TYPE_MAP[employmentType] ?? "FULL_TIME";

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title,
    description,
    hiringOrganization: {
      "@type": "Organization",
      name: companyName,
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: location,
      },
    },
    employmentType: mappedEmploymentType,
    datePosted,
    jobLocationType,
    ...(salaryAmount != null && {
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: salaryCurrency,
        value: {
          "@type": "QuantitativeValue",
          value: salaryAmount,
          unitText: SALARY_UNIT_MAP[salaryFrequency] ?? "YEAR",
        },
      },
    }),
    ...(validThrough && { validThrough }),
    ...(applicantLocationRequirements && {
      applicantLocationRequirements,
    }),
  };

  return (
    <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
  );
};

// Vehicle Schema.org structured data
export type VehicleStructuredDataProps = {
  brand: string;
  model: string;
  year: number;
  mileage?: number;
  price: number;
  currency?: string;
  sellerName: string;
  location: string;
  description: string;
  images?: string[];
  vehicleCondition?: "NewCondition" | "UsedCondition" | "DamagedCondition";
};

export const VehicleStructuredData: React.FC<VehicleStructuredDataProps> = ({
  brand,
  model,
  year,
  mileage,
  price,
  currency = "EUR",
  sellerName,
  location,
  description,
  images = [],
  vehicleCondition = "UsedCondition",
}) => {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Car",
    brand: {
      "@type": "Brand",
      name: brand,
    },
    model,
    vehicleModelDate: year.toString(),
    mileageFromOdometer: mileage
      ? {
          "@type": "QuantitativeValue",
          value: mileage,
          unitCode: "SMI", // Statute mile
        }
      : undefined,
    offers: {
      "@type": "Offer",
      price,
      priceCurrency: currency,
      availability: "https://schema.org/InStock",
      seller: {
        "@type": "Person",
        name: sellerName,
      },
    },
    description,
    vehicleCondition: `https://schema.org/${vehicleCondition}`,
    location: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: location,
      },
    },
    ...(images.length > 0 && { image: images }),
  };

  // Remove undefined properties
  const cleanStructuredData = JSON.parse(JSON.stringify(structuredData));

  return (
    <script type="application/ld+json">
      {JSON.stringify(cleanStructuredData)}
    </script>
  );
};

// Website Schema.org structured data
export const WebsiteStructuredData: React.FC = () => {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Backpacker Portal",
    url: "https://www.backpackerportal.com",
    description:
      "Platform for travelers - jobs, vehicle buying and selling, community",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate:
          "https://www.backpackerportal.com/marketplace/jobs?q={search_term_string}",
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
  );
};

// BreadcrumbList Schema.org structured data
export type BreadcrumbItem = {
  name: string;
  url: string;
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
