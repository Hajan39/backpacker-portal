import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { GoogleLogo } from "@/components/common/brand-icons";
import { Button } from "@/components/ui/button";

/** Google comes first: one tap, and nothing to type on a phone. */
export function GoogleOption({
  disabled,
  onClick,
  children,
}: {
  disabled: boolean;
  onClick: () => void;
  /** Another way to sign in without typing. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Button
        className="h-11 w-full gap-2"
        data-testid="google-signin"
        disabled={disabled}
        onClick={onClick}
        type="button"
        variant="outline"
      >
        <GoogleLogo className="size-5" />
        {t("auth.signInWithGoogle")}
      </Button>
      {children}
      <div className="flex items-center gap-3 text-muted-foreground text-sm">
        <span className="h-px flex-1 bg-border" />
        {t("auth.orWithEmail")}
        <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}
