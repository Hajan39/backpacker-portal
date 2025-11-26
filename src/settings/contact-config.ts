/**
 * Centralized contact information and external links configuration
 * Update this file to change contact details across the entire application
 */

export const CONTACT_CONFIG = {
  // Company Information
  company: {
    name: "BackpackerPortal",
    legalName: "Backpacker Portal s.r.o.",
    registrationNumber: "123456789", // IČO
    vatNumber: "CZ123456789", // DIČ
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
    main: "+420 123 456 789",
    support: "+420 123 456 789",
  },

  // Physical Address
  address: {
    street: "Example Street 123",
    city: "Prague",
    postalCode: "110 00",
    country: "Czech Republic",
    countryCode: "CZ",
    // Localized versions
    cs: {
      street: "Příkladová ulice 123",
      city: "Praha",
      postalCode: "110 00",
      country: "Česká republika",
    },
    es: {
      street: "Calle Ejemplo 123",
      city: "Praga",
      postalCode: "110 00",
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

/**
 * Helper functions to get formatted contact information
 */
export const getFullAddress = (locale: "en" | "cs" | "es" = "en"): string => {
  const addr =
    locale === "en" ? CONTACT_CONFIG.address : CONTACT_CONFIG.address[locale];
  return `${addr.street}, ${addr.postalCode} ${addr.city}, ${addr.country}`;
};

export const getContactEmail = (
  type: keyof typeof CONTACT_CONFIG.email = "general"
): string => CONTACT_CONFIG.email[type];

export const getContactPhone = (
  type: keyof typeof CONTACT_CONFIG.phone = "main"
): string => CONTACT_CONFIG.phone[type];

export const getSocialLink = (
  platform: keyof typeof CONTACT_CONFIG.social
): string => CONTACT_CONFIG.social[platform];

export const getExternalLink = (
  platform: keyof typeof CONTACT_CONFIG.external
): string => CONTACT_CONFIG.external[platform];
