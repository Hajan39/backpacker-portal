import { Button } from "@ui/button";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

type GuestRestrictionBannerProps = {
  title: string;
  message: string;
  actionType?: "login" | "register" | "both";
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
  className?: string;
};

const GuestRestrictionBanner: React.FC<GuestRestrictionBannerProps> = ({
  title,
  message,
  actionType = "both",
  onLoginClick,
  onRegisterClick,
  className,
}) => {
  const { t } = useTranslation();

  const handleLoginClick = () => {
    if (onLoginClick) {
      onLoginClick();
    } else {
      // Fallback: try to find login button and click it
      const loginButton = document.querySelector('[data-auth="login"]');
      if (loginButton instanceof HTMLElement) {
        loginButton.click();
      }
    }
  };

  const handleRegisterClick = () => {
    if (onRegisterClick) {
      onRegisterClick();
    } else {
      // Fallback: try to find register button and click it
      const registerButton = document.querySelector('[data-auth="register"]');
      if (registerButton instanceof HTMLElement) {
        registerButton.click();
      }
    }
  };

  return (
    <div className={cn("py-6", className)}>
      <h3 className="mb-1 font-semibold text-foreground text-lg">{title}</h3>
      <p className="mb-4 text-foreground">{message}</p>
      <div className="flex flex-wrap gap-3">
        {actionType === "login" || actionType === "both" ? (
          <Button onClick={handleLoginClick} variant="default">
            {t("auth.signIn", "Sign In")}
          </Button>
        ) : null}
        {actionType === "register" || actionType === "both" ? (
          <Button onClick={handleRegisterClick} variant="outline">
            {t("auth.signUp", "Sign Up")}
          </Button>
        ) : null}
      </div>
    </div>
  );
};

export default GuestRestrictionBanner;
