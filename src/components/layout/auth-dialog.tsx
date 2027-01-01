import { CodeForm } from "@forms/auth/code-form";
import ForgotPasswordForm from "@forms/auth/forgot-password-form";
import LoginForm from "@forms/auth/login-form";
import RegisterForm from "@forms/auth/register-form";
import { Dialog, DialogContent } from "@ui/dialog";
import { useTranslation } from "react-i18next";
import { AuthDialogContext } from "@/components/forms/auth/auth-heading";
import { useVisibleArea } from "@/hooks/use-visible-area";
import { hasKeyboard } from "@/utils/has-keyboard";
import type { AuthMode } from "./auth-events";

/** On a phone the keyboard opens only once somebody taps a field. */
const focusWithoutKeyboard = (event: Event) => {
  event.preventDefault();
  const dialog = event.currentTarget as HTMLElement;
  const email = dialog.querySelector<HTMLElement>('input[type="email"]');
  (hasKeyboard() && email ? email : dialog).focus();
};

type AuthDialogProps = {
  open: boolean;
  mode: AuthMode;
  /** Explain that sign-in is needed to continue to the requested page. */
  showNotice: boolean;
  onModeChange: (mode: AuthMode) => void;
  onDismiss: () => void;
  onSuccess: () => void;
  onCloseAutoFocus: (event: Event) => void;
};

export function AuthDialog({
  open,
  mode,
  showNotice,
  onModeChange,
  onDismiss,
  onSuccess,
  onCloseAutoFocus,
}: AuthDialogProps) {
  const { t } = useTranslation();
  useVisibleArea(open);

  return (
    <Dialog
      onOpenChange={(next) => {
        if (!next) {
          onDismiss();
        }
      }}
      open={open}
    >
      <DialogContent
        className="z-100 max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto rounded-2xl bg-card px-6 pt-10 pb-6 outline-none max-sm:top-[calc(var(--visible-top,0px)+1rem)] max-sm:max-h-[calc(var(--visible-height,100dvh)-2rem)] max-sm:translate-y-0 sm:max-w-md"
        onCloseAutoFocus={onCloseAutoFocus}
        onOpenAutoFocus={focusWithoutKeyboard}
        overlayClassName="z-100 bg-black/50"
      >
        <AuthDialogContext value={true}>
          {showNotice && (
            <p className="rounded-md bg-muted px-3 py-2 text-center font-medium text-foreground text-sm">
              {t("auth.signInToContinue", "Sign in to continue")}
            </p>
          )}
          {mode === "login" && (
            <LoginForm
              onCode={() => onModeChange("code")}
              onForgotPassword={() => onModeChange("forgot-password")}
              onSuccess={onSuccess}
              onToggleMode={() => onModeChange("register")}
            />
          )}
          {mode === "register" && (
            <RegisterForm
              onSuccess={onSuccess}
              onToggleMode={() => onModeChange("login")}
            />
          )}
          {mode === "code" && (
            <CodeForm
              onBackToLogin={() => onModeChange("login")}
              onSuccess={onSuccess}
            />
          )}
          {mode === "forgot-password" && (
            <ForgotPasswordForm
              onBackToLogin={() => onModeChange("login")}
              onClose={onDismiss}
            />
          )}
        </AuthDialogContext>
      </DialogContent>
    </Dialog>
  );
}
