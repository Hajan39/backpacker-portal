import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Asks readers to add what they know. Guests sign in on the way. */
export function WriteInvite({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <Card className={cn("items-start gap-3 p-5", className)}>
      <h2 className="font-semibold text-foreground text-lg">
        {t("travelLogs.invite.title")}
      </h2>
      <p>{t("travelLogs.invite.text")}</p>
      <Button asChild variant="outline">
        <Link to="/travel-logs/create">{t("travelLogs.write")}</Link>
      </Button>
    </Card>
  );
}
