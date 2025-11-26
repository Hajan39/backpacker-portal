# Contact Config Migration Guide

This guide shows how to migrate from hardcoded contact values in translation files to using the centralized `contact-config.ts`.

## Problem

Previously, contact information was hardcoded in multiple places:
- Translation files (en/cs/es)
- Individual page components
- Multiple copies of the same email/phone numbers

## Solution

All contact data is now in `src/settings/contact-config.ts` (single source of truth).

---

## Translation Files - Before & After

### ❌ BEFORE: Hardcoded values

```json
{
  "privacy": {
    "contact": {
      "title": "Contact for privacy questions",
      "description": "Have questions about privacy? Contact us:",
      "email": "Email",
      "emailValue": "privacy@backpackerportal.com",
      "address": "Address",
      "addressValue": "Prague, Czech Republic",
      "phone": "Phone",
      "phoneValue": "+420 123 456 789"
    }
  }
}
```

### ✅ AFTER: Labels only (values from config)

```json
{
  "privacy": {
    "contact": {
      "title": "Contact for privacy questions",
      "description": "Have questions about privacy? Contact us:",
      "email": "Email",
      "address": "Address",
      "phone": "Phone"
    }
  }
}
```

**Component uses config for actual values:**

```tsx
import { getLocalizedContactInfo } from "@/utils/contact-helpers";
import { useTranslation } from "react-i18next";

function PrivacyContact() {
  const { t, i18n } = useTranslation();
  const contact = getLocalizedContactInfo(i18n.language as "en" | "cs" | "es");

  return (
    <div>
      <p>
        <strong>{t("privacy.contact.email")}:</strong>
        {contact.email.privacy}
      </p>
      <p>
        <strong>{t("privacy.contact.phone")}:</strong>
        {contact.phone.main}
      </p>
      <p>
        <strong>{t("privacy.contact.address")}:</strong>
        {contact.address.cityCountry}
      </p>
    </div>
  );
}
```

---

## Component Code - Before & After

### ❌ BEFORE: Hardcoded in component

```tsx
const departments = [
  {
    id: "support",
    email: "support@backpackerportal.com",
  },
  {
    id: "business",
    email: "business@backpackerportal.com",
  }
];
```

### ✅ AFTER: Use config

```tsx
import { getContactEmail } from "@/settings/contact-config";

const departments = [
  {
    id: "support",
    email: getContactEmail("support"),
  },
  {
    id: "business",
    email: getContactEmail("business"),
  }
];
```

---

## Social Media Links

### ❌ BEFORE: Hardcoded URLs

```tsx
const social = {
  facebook: "https://facebook.com/backpackerportal",
  instagram: "https://instagram.com/backpackerportal"
};
```

### ✅ AFTER: Use config

```tsx
import { CONTACT_CONFIG, getSocialLink } from "@/settings/contact-config";

const social = {
  facebook: getSocialLink("facebook"),
  instagram: getSocialLink("instagram")
};

// Or access all at once:
const allSocial = CONTACT_CONFIG.social;
```

---

## Cleanup Checklist

When updating translation files (en/cs/es):

- [ ] Remove `emailValue` keys
- [ ] Remove `phoneValue` keys
- [ ] Remove `addressValue` keys
- [ ] Keep only label keys: `email`, `phone`, `address`
- [ ] Verify all three languages work

### Search for these hardcoded values:

```
"emailValue"
"phoneValue"
"addressValue"
"privacy@backpackerportal.com"
"contact@backpackerportal.com"
"support@backpackerportal.com"
"+420 123 456 789"
"Prague, Czech Republic"
"Praha, Česká republika"
"Praga, República Checa"
```

---

## Files Already Migrated

### Pages
- ✅ `src/pages/info/contact-page.tsx`
- ✅ `src/pages/legal/privacy-policy-page.tsx`
- ✅ `src/pages/legal/terms-of-service-page.tsx`

### Config Files
- ✅ `src/settings/contact-config.ts` - Central config
- ✅ `src/utils/contact-helpers.ts` - Helper functions

---

## Files Still Using Hardcoded Values

Translation files still contain hardcoded contact values for backwards compatibility. These can be removed once all components are migrated:

- `public/locales/en/translation.json` - Lines with `emailValue`, `phoneValue`, `addressValue`
- `public/locales/cs/translation.json` - Lines with `emailValue`, `phoneValue`, `addressValue`
- `public/locales/es/translation.json` - Lines with `emailValue`, `phoneValue`, `addressValue`

**Note**: These values are no longer used by migrated components but may be referenced by older code.

---

## Benefits

1. **Single source of truth** - Update once in `contact-config.ts`
2. **Type-safe access** - TypeScript autocomplete for all contact fields
3. **Localization built-in** - Address translations (cs, es) included
4. **Consistency** - Same values across all pages
5. **Easy maintenance** - One file to update instead of many
6. **No duplication** - Contact info not copied across translations

---

## How to Add New Contact Info

1. **Update config**: Add to `src/settings/contact-config.ts`

```ts
export const CONTACT_CONFIG = {
  email: {
    general: "contact@backpackerportal.com",
    support: "support@backpackerportal.com",
    press: "press@backpackerportal.com",  // ← New
  }
}
```

2. **Use in component**:

```tsx
import { getContactEmail } from "@/settings/contact-config";

const pressEmail = getContactEmail("press");
```

3. **Add translation labels** (if needed):

```json
{
  "contact": {
    "departments": {
      "press": {
        "title": "Press",
        "description": "Media inquiries"
      }
    }
  }
}
```

That's it! No need to update multiple files or duplicate values.
