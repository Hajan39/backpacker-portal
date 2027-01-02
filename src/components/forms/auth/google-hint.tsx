import { useTranslation } from "react-i18next";

/** For a member with a Google account where it cannot be used. */
export function GoogleHint() {
  const { t } = useTranslation(["app", "translation"]);
  return (
    <p className="text-muted-foreground text-sm">
      {t("google", { link: t("translation:auth.forgotPassword") })}
    </p>
  );
}
