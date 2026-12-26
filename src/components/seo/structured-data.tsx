import type React from "react";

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
