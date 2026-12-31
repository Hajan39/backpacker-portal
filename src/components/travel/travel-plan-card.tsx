import { Link } from "@tanstack/react-router";
import { Calendar, Globe, Lock, MapPin, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  CardArrow,
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { TravelPlan } from "@/types/travel";
import { formatDate } from "@/utils/format-date";
import { tripDays } from "@/utils/trip-days";

type TravelPlanCardProps = {
  plan: TravelPlan;
  showActions?: boolean;
  variant?: "default" | "shared";
};

export function TravelPlanCard({
  plan,
  showActions: _showActions = false,
  variant = "default",
}: TravelPlanCardProps) {
  const { t } = useTranslation();

  const days = tripDays(plan.start_date, plan.end_date);

  return (
    <Card
      className={cn("h-full gap-0 p-4", clickableCardClass)}
      data-testid="trip-card"
    >
      {variant === "shared" && (
        <div className="mb-2 flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <Badge className="bg-primary-soft text-primary text-xs">
            {t("travel.shared.badge", "Shared")}
          </Badge>
        </div>
      )}

      {/* Header */}
      <div className="mb-3 flex items-start justify-between gap-2">
        <h3 className="line-clamp-2 font-semibold text-foreground">
          <Link
            className={cardLinkClass}
            params={{ planId: plan.id }}
            to="/travel/$planId"
          >
            {plan.title}
          </Link>
        </h3>
        <CardArrow />
      </div>

      {/* Destinations */}
      {plan.destinations && plan.destinations.length > 0 && (
        <div className="mb-3 flex items-center gap-2 text-muted-foreground text-sm">
          <MapPin className="h-4 w-4 text-muted-foreground" />
          <span className="line-clamp-1">{plan.destinations.join(" • ")}</span>
        </div>
      )}

      {/* Dates and Duration */}
      <div className="mb-3 space-y-1 text-muted-foreground text-sm">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span>
            {formatDate(plan.start_date) || "—"} –{" "}
            {formatDate(plan.end_date) || "—"}
          </span>
        </div>
        <div className="ml-6 text-muted-foreground text-xs">
          {t("travel.duration", "Duration")}:{" "}
          {days ? t("travel.dayCount", { count: days }) : "—"}
        </div>
      </div>

      {/* Notes Preview */}
      {plan.notes && (
        <p className="mb-3 line-clamp-2 text-muted-foreground text-sm">
          {plan.notes}
        </p>
      )}

      {/* Footer */}
      <div className="mt-auto flex items-center justify-between text-muted-foreground text-xs">
        <div className="flex items-center gap-1">
          {plan.visibility === "PUBLIC" ? (
            <Globe aria-hidden="true" className="size-3" />
          ) : (
            <Lock aria-hidden="true" className="size-3" />
          )}
          <span>
            {plan.visibility === "PUBLIC"
              ? t("travel.public", "Public")
              : t("travel.private", "Private")}
          </span>
        </div>
      </div>
    </Card>
  );
}
