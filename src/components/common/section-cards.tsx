import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * Reusable component for section overview cards (marketplace, travel, etc.)
 */

export type SectionCard = {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  to: string;
  createTo?: string;
  color: string;
  bgColor: string;
  disabled?: boolean;
};

type SectionCardsProps = {
  sections: SectionCard[];
  title?: string;
  subtitle?: string;
  className?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
};

export const SectionCards: React.FC<SectionCardsProps> = ({
  sections,
  title,
  subtitle,
  className = "",
  maxWidth = "lg",
}) => {
  const { t } = useTranslation();

  const maxWidthClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-4xl",
    xl: "max-w-6xl",
    "2xl": "max-w-7xl",
    full: "max-w-none",
  };

  return (
    <div className={`${maxWidthClasses[maxWidth]} mx-auto ${className}`}>
      {(title || subtitle) && (
        <div className="mb-8 text-center">
          {title && (
            <h1 className="mb-4 font-semibold text-3xl text-foreground">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
              {subtitle}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Card
              className="transition-shadow hover:shadow-lg"
              key={section.to}
            >
              <CardHeader>
                <div
                  className={`h-12 w-12 rounded-lg ${section.bgColor} mb-4 flex items-center justify-center`}
                >
                  <Icon className={`h-6 w-6 ${section.color}`} />
                </div>
                <CardTitle className="text-xl">{section.title}</CardTitle>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-3">
                  <Button
                    asChild
                    className="flex-1"
                    disabled={section.disabled}
                  >
                    <Link
                      aria-label={`${t("common.browse")}: ${section.title}`}
                      to={section.to}
                    >
                      {t("common.browse")}
                    </Link>
                  </Button>
                  {section.createTo && (
                    <Button
                      asChild
                      disabled={section.disabled}
                      size="icon"
                      variant="outline"
                    >
                      <Link
                        aria-label={t("common.create", "Create")}
                        to={section.createTo}
                      >
                        <Plus className="h-4 w-4" />
                      </Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
