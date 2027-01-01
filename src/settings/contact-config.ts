/**
 * Centralized contact information and external links configuration
 * Update this file to change contact details across the entire application
 */

export const CONTACT_CONFIG = {
  // Company Information
  company: {
    name: "BackpackerPortal",
    legalName: "Jan Hanč",
    registrationNumber: "06328229", // IČO
  },

  // Email Addresses
  email: {
    general: "contact@backpackerportal.com",
    support: "support@backpackerportal.com",
    business: "business@backpackerportal.com",
    feedback: "feedback@backpackerportal.com",
    privacy: "privacy@backpackerportal.com",
    legal: "legal@backpackerportal.com",
  },

  // Phone Numbers
  phone: {
    main: "+420 734 839 007",
    support: "+420 734 839 007",
  },

  // Physical Address
  address: {
    street: "Ústecká 94/9",
    city: "Povrly",
    postalCode: "403 32",
    country: "Czech Republic",
    countryCode: "CZ",
    // Localized versions
    cs: {
      street: "Ústecká 94/9",
      city: "Povrly",
      postalCode: "403 32",
      country: "Česká republika",
    },
    es: {
      street: "Ústecká 94/9",
      city: "Povrly",
      postalCode: "403 32",
      country: "República Checa",
    },
  },

  // Business Hours
  businessHours: {
    weekdays: "Mon-Fri, 9:00-17:00 CET",
    weekend: "Closed",
    timezone: "CET",
  },

  // Social Media Links
  social: {
    facebook: "https://facebook.com/backpackerportal",
    instagram: "https://instagram.com/backpackerportal",
    twitter: "https://twitter.com/backpackerportal",
    linkedin: "https://linkedin.com/company/backpackerportal",
    youtube: "https://youtube.com/@backpackerportal",
  },

  // External Platform Links
  external: {
    github: "https://github.com/backpackerportal",
    blog: "https://blog.backpackerportal.com",
    status: "https://status.backpackerportal.com",
    helpCenter: "https://help.backpackerportal.com",
    community: "https://community.backpackerportal.com",
  },

  // Default Map Center (for listings, travel plans, etc.)
  mapDefaults: {
    latitude: 50.0755,
    longitude: 14.4378,
    zoom: 12,
    city: "Prague",
  },
} as const;

export const getContactEmail = (
  type: keyof typeof CONTACT_CONFIG.email = "general"
): string => CONTACT_CONFIG.email[type];

/** On one line. Languages without an address of their own get the English one. */
export function fullAddress(locale = "en"): string {
  const { cs, es, ...english } = CONTACT_CONFIG.address;
  const { street, postalCode, city, country } = { cs, es }[locale] ?? english;
  return `${street}, ${postalCode} ${city}, ${country}`;
}
