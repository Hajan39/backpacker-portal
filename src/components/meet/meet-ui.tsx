import { useAuth } from "@contexts/auth/auth-context";
import { useMessages } from "@contexts/messages/messages-context";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { FieldHelp } from "@ui/field-help";
import { RequiredMark } from "@ui/label";
import { MessageSquare } from "lucide-react";
import { type ReactNode, useId } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Notice } from "@/components/common/notice";
import { requestAuth } from "@/components/layout/auth-events";
import { cn } from "@/lib/utils";

/** Shared by "Who is nearby" and "Shared rides". */

export const fieldClass =
  "min-h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-base text-foreground";

/** Marked by itself when the control in it is `required`. */
export function Field({
  label,
  help,
  children,
}: {
  label: string;
  /** A key of `help.json`. */
  help?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="relative min-w-0">
      {/* biome-ignore lint/a11y/noLabelWithoutControl: the control is the child. */}
      <label className="group/field flex min-w-0 flex-col gap-2 font-medium text-foreground text-sm">
        <span className={cn("leading-6", help && "pr-8")} id={id}>
          {label}
          <RequiredMark className="hidden group-has-required/field:inline" />
        </span>
        {children}
      </label>
      {help && (
        <FieldHelp
          className="absolute top-0 right-0"
          labelId={id}
          topic={help}
        />
      )}
    </div>
  );
}

export function SignInNotice({
  text,
  button,
  next,
}: {
  text: string;
  button: string;
  next: string;
}) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-6 text-center">
      <p className="mb-4 text-foreground">{text}</p>
      <Button onClick={() => requestAuth({ next })}>{button}</Button>
    </div>
  );
}

export function SafetyNote({ children }: { children: ReactNode }) {
  return <Notice tone="warning">{children}</Notice>;
}

export function MessageButton({ memberId }: { memberId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { openOrStartConversation } = useMessages();
  return (
    <Button
      className="gap-2"
      onClick={() => {
        if (!currentUser) {
          requestAuth({ next: window.location.pathname });
          return;
        }
        void openOrStartConversation({
          type: "USER",
          participant_ids: [memberId],
        })
          .then(async (convId) => {
            await navigate({ to: "/me/messages", search: { convId } });
          })
          .catch(() =>
            toast.error(t("messages.sendFailed", "Failed to send message"))
          );
      }}
      type="button"
      variant="outline"
    >
      <MessageSquare aria-hidden className="size-4" />
      {t("contact.form.send", "Send Message")}
    </Button>
  );
}
