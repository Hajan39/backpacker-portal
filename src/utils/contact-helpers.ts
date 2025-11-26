import { CONTACT_CONFIG, getContactEmail } from "@/settings/contact-config";

/**
 * Helper to get localized contact information for use in translations and components
 */
export const getLocalizedContactInfo = (locale: "en" | "cs" | "es" = "en") => {
  const address =
    locale === "en" ? CONTACT_CONFIG.address : CONTACT_CONFIG.address[locale];

  return {
    email: {
      general: getContactEmail("general"),
      support: getContactEmail("support"),
      business: getContactEmail("business"),
      feedback: getContactEmail("feedback"),
      privacy: getContactEmail("privacy"),
      legal: getContactEmail("legal"),
    },
    phone: {
      main: CONTACT_CONFIG.phone.main,
      support: CONTACT_CONFIG.phone.support,
    },
    address: {
      street: address.street,
      city: address.city,
      postalCode: address.postalCode,
      country: address.country,
      full: `${address.street}, ${address.postalCode} ${address.city}, ${address.country}`,
      cityCountry: `${address.city}, ${address.country}`,
    },
    businessHours: {
      weekdays: CONTACT_CONFIG.businessHours.weekdays,
      weekend: CONTACT_CONFIG.businessHours.weekend,
      timezone: CONTACT_CONFIG.businessHours.timezone,
    },
    company: {
      name: CONTACT_CONFIG.company.name,
      legalName: CONTACT_CONFIG.company.legalName,
    },
  };
};

/**
 * Get privacy contact email (convenience function)
 */
export const getPrivacyEmail = (): string => getContactEmail("privacy");

/**
 * Get support contact email (convenience function)
 */
export const getSupportEmail = (): string => getContactEmail("support");

/**
 * Get general contact email (convenience function)
 */
export const getGeneralEmail = (): string => getContactEmail("general");
