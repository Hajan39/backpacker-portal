import { Link, type LinkProps } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import {
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type SectionCard = {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  to: LinkProps["to"];
  createTo: LinkProps["to"];
  /** What the plus does, for people who do not see the card around it. */
  createLabel: string;
  color: string;
  bgColor: string;
};

/** Parts of a section, one low row each: open it, or add something to it. */
export function SectionCards({ sections }: { sections: SectionCard[] }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-3 pb-6 md:grid-cols-2 md:gap-6 md:pb-12">
      {sections.map(({ icon: Icon, ...section }) => (
        <Card
          className={cn(
            "flex-row items-center gap-3 px-4 sm:px-6",
            clickableCardClass
          )}
          key={section.to}
        >
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-lg",
              section.bgColor
            )}
          >
            <Icon className={cn("size-5", section.color)} />
          </div>
          <div className="min-w-0 flex-1">
            <CardTitle className="text-lg">
              <Link
                aria-label={`${t("common.browse")}: ${section.title}`}
                className={cn("inline-flex items-center gap-1", cardLinkClass)}
                to={section.to}
              >
                {section.title}
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
              </Link>
            </CardTitle>
            <CardDescription>{section.description}</CardDescription>
          </div>
          <Button
            asChild
            className="relative z-10"
            size="icon"
            variant="outline"
          >
            <Link aria-label={section.createLabel} to={section.createTo}>
              <Plus aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        </Card>
      ))}
    </div>
  );
}
