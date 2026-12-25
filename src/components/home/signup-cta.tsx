import { UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";

type SignupCtaProps = {
  onRegister: () => void;
};

export function SignupCta({ onRegister }: SignupCtaProps) {
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-4xl px-4 pt-4 pb-16 sm:px-6">
      <div className="rounded-2xl bg-primary px-6 py-10 text-center shadow-sm">
        <h2 className="font-bold text-2xl text-white tracking-tight">
          {t("homepage.finalCta.heading", "Found something you like?")}
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-primary-foreground">
          {t(
            "homepage.finalCta.text",
            "Create a free account to save jobs and come back to them later."
          )}
        </p>
        <button
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-card px-6 font-semibold text-primary transition-colors hover:bg-primary-soft"
          onClick={onRegister}
          type="button"
        >
          <UserPlus aria-hidden="true" className="h-5 w-5" />
          {t("homepage.finalCta.action", "Create a free account")}
        </button>
      </div>
    </section>
  );
}
