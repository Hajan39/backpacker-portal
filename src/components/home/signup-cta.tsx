import { UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";

type SignupCtaProps = {
  onRegister: () => void;
};

export function SignupCta({ onRegister }: SignupCtaProps) {
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-7xl px-4 pt-4 pb-10 sm:px-6 lg:px-8">
      <div className="rounded-xl bg-primary px-5 py-8 sm:px-10 sm:py-10">
        <h2 className="font-semibold text-2xl text-white tracking-tight">
          {t("homepage.finalCta.heading", "Found something you like?")}
        </h2>
        <p className="mt-2 max-w-xl text-primary-foreground">
          {t(
            "homepage.finalCta.text",
            "Create a free account to save jobs and come back to them later."
          )}
        </p>
        <button
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-lg bg-card px-5 font-medium text-primary transition-colors hover:bg-primary-soft"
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
