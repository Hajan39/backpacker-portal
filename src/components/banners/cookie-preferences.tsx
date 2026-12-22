import { Button } from "@ui/button";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import type { CookieConsents } from "@/services/gdpr/gdpr-service";

type OptionalConsent = "functional" | "analytics" | "marketing";

type CookiePreferencesProps = {
  onSave: (consents: CookieConsents) => void;
};

/** Per-category choice shown inside the cookie banner. */
export function CookiePreferences({ onSave }: CookiePreferencesProps) {
  const { t } = useTranslation();
  const id = useId();
  const [choice, setChoice] = useState<Record<OptionalConsent, boolean>>({
    functional: false,
    analytics: false,
    marketing: false,
  });

  const categories: { key: OptionalConsent; label: string }[] = [
    {
      key: "functional",
      label: t("gdpr.cookieBanner.categories.functional", "Functional"),
    },
    {
      key: "analytics",
      label: t("gdpr.cookieBanner.categories.analytics", "Analytics"),
    },
    {
      key: "marketing",
      label: t("gdpr.cookieBanner.categories.marketing", "Marketing"),
    },
  ];

  return (
    <fieldset className="mb-2.5 border-slate-200 border-t pt-2 text-slate-700 text-sm">
      <legend className="sr-only">
        {t("gdpr.cookieBanner.preferences", "Cookie preferences")}
      </legend>
      <label className="flex min-h-8 items-center gap-2" htmlFor={id}>
        <input checked className="size-4" disabled id={id} type="checkbox" />
        {t("gdpr.cookieBanner.categories.necessary", "Necessary (always on)")}
      </label>
      {categories.map(({ key, label }) => (
        <label
          className="flex min-h-8 cursor-pointer items-center gap-2"
          htmlFor={`${id}-${key}`}
          key={key}
        >
          <input
            checked={choice[key]}
            className="size-4 accent-primary-900"
            id={`${id}-${key}`}
            onChange={(event) =>
              setChoice((previous) => ({
                ...previous,
                [key]: event.target.checked,
              }))
            }
            type="checkbox"
          />
          {label}
        </label>
      ))}
      <Button
        className="mt-1 h-10 w-full rounded-xl"
        onClick={() => onSave({ essential: true, ...choice })}
        size="sm"
        variant="outline"
      >
        {t("gdpr.cookieBanner.save", "Save preferences")}
      </Button>
    </fieldset>
  );
}
