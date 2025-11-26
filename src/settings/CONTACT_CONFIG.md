# Contact Configuration

This file (`src/settings/contact-config.ts`) contains all centralized contact information and external links for the Backpacker Portal application.

## Purpose

Instead of hardcoding contact details throughout the codebase, all contact information is managed in one place. This makes it easy to update email addresses, phone numbers, physical addresses, and external links without searching through multiple files.

## Configuration Structure

### Company Information
- Company name and legal name
- Registration number (IČO)
- VAT number (DIČ)

### Email Addresses
- `general` - Main contact email
- `support` - Technical support
- `business` - Business inquiries and partnerships
- `feedback` - User feedback and suggestions
- `privacy` - Privacy-related questions
- `legal` - Legal matters and terms of service

### Phone Numbers
- `main` - Primary phone number
- `support` - Support hotline

### Physical Address
- Street address, city, postal code, country
- **Localized versions** for Czech (`cs`) and Spanish (`es`)
- Used in privacy policy, terms of service, contact page

### Business Hours
- Weekdays schedule
- Weekend availability
- Timezone information

### Social Media Links
- Facebook, Instagram, Twitter, LinkedIn, YouTube

### External Platform Links
- GitHub repository
- Blog, status page, help center, community forum

### Map Defaults
- Default coordinates for map components (listings, travel plans)
- Currently set to Prague, Czech Republic

## Usage Examples

### Import the configuration

```tsx
import { CONTACT_CONFIG, getContactEmail } from "@/settings/contact-config";
```

### Direct access

```tsx
const email = CONTACT_CONFIG.email.support;
const phone = CONTACT_CONFIG.phone.main;
const city = CONTACT_CONFIG.address.city;
```

### Using helper functions

```tsx
// Get specific email
const supportEmail = getContactEmail("support");
const privacyEmail = getContactEmail("privacy");

// Get localized contact info
import { getLocalizedContactInfo } from "@/utils/contact-helpers";

const { t, i18n } = useTranslation();
const contact = getLocalizedContactInfo(i18n.language as "en" | "cs" | "es");

// Use in component
<p>Email: {contact.email.support}</p>
<p>Phone: {contact.phone.main}</p>
<p>Address: {contact.address.cityCountry}</p>
```

### Convenience helpers

```tsx
import { getPrivacyEmail, getSupportEmail, getGeneralEmail } from "@/utils/contact-helpers";

const privacyEmail = getPrivacyEmail();    // privacy@backpackerportal.com
const supportEmail = getSupportEmail();    // support@backpackerportal.com
const generalEmail = getGeneralEmail();    // contact@backpackerportal.com
```

## How to Update

1. **Edit contact details**: Open `src/settings/contact-config.ts`
2. **Update values**: Change email addresses, phone numbers, address, etc.
3. **Localized addresses**: Update translations in `address.cs` and `address.es` sections
4. **Save**: All pages using the config will automatically reflect the changes

## Files Using Contact Config

### Pages
- `src/pages/info/contact-page.tsx` - Main contact page with form
- `src/pages/legal/privacy-policy-page.tsx` - Privacy policy contact section
- `src/pages/legal/terms-of-service-page.tsx` - Terms of service contact info
- `src/pages/legal/cookies-policy-page.tsx` - Cookie policy (if applicable)

### Translation Files
- `public/locales/en/translation.json` - English translations
- `public/locales/cs/translation.json` - Czech translations
- `public/locales/es/translation.json` - Spanish translations

**Note**: Translation files should reference labels, not hardcoded values. Actual contact data comes from `contact-config.ts`.

## Best Practices

1. **Always use the config** - Don't hardcode contact info in components
2. **Use localized versions** - For addresses, use `getLocalizedContactInfo(locale)`
3. **Update in one place** - All changes in `contact-config.ts` propagate everywhere
4. **Test after changes** - Verify contact page, privacy policy, and terms of service display correctly

## Social Media & External Links

When adding new social media platforms or external links:

1. Add to `CONTACT_CONFIG.social` or `CONTACT_CONFIG.external`
2. Use helper functions `getSocialLink()` or `getExternalLink()` to access
3. Update footer component if needed

## Map Defaults

The `mapDefaults` section provides fallback coordinates for map components:
- Used when no user location or listing coordinates are available
- Currently centered on Prague (company location)
- Update if company relocates or for different default center

## Migration Notes

Previously, contact information was scattered across:
- Translation files (hardcoded values)
- Individual page components (inline strings)
- Multiple copies of the same email/phone

Now consolidated into:
- **Single source of truth**: `contact-config.ts`
- **Helper utilities**: `contact-helpers.ts`
- **Components**: Import and use config values

This improves maintainability and consistency across the application.
