import { useMessages } from "@contexts/messages/messages-context";
import { Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { CountBadge } from "./count-badge";

export function MessagesLink() {
  const { t } = useTranslation();
  const { unreadCount } = useMessages();
  return (
    <Button
      asChild
      className="relative rounded-full text-muted-foreground"
      size="icon"
      variant="ghost"
    >
      <Link aria-label={t("navigation.messages", "Messages")} to="/me/messages">
        <MessageCircle aria-hidden="true" className="size-5" />
        <CountBadge count={unreadCount} />
      </Link>
    </Button>
  );
}
