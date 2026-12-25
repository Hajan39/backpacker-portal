import { useMessages } from "@contexts/messages/messages-context";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { MessageSquare, ShieldCheck, User } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { requestAuth } from "@/components/layout/auth-events";

/** Shared by "Who is nearby" and "Shared rides". */

export const fieldClass =
  "min-h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-base text-foreground";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is the child.
    <label className="flex min-w-0 flex-col gap-1 font-medium text-foreground text-sm">
      {label}
      {children}
      {hint && (
        <span className="font-normal text-muted-foreground">{hint}</span>
      )}
    </label>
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
  return (
    <p className="flex gap-3 rounded-xl border border-warning-line bg-warning-soft p-4 text-sm text-warning">
      <ShieldCheck aria-hidden className="size-5 shrink-0" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

export function Avatar({ picture }: { picture: string | null }) {
  return picture ? (
    <img
      alt=""
      className="size-11 shrink-0 rounded-full object-cover"
      height={44}
      src={picture}
      width={44}
    />
  ) : (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted">
      <User aria-hidden className="size-5 text-muted-foreground" />
    </span>
  );
}

export function MessageButton({ memberId }: { memberId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { openOrStartConversation } = useMessages();
  return (
    <Button
      className="gap-2"
      onClick={() => {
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
      variant="outline"
    >
      <MessageSquare aria-hidden className="size-4" />
      {t("contact.form.send", "Send Message")}
    </Button>
  );
}
