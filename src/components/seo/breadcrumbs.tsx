import { useNavigate } from "@tanstack/react-router";
import { ChevronRight, Home } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { sectionName } from "./section-names";

export type BreadcrumbItem = {
  name: string;
  url: string;
  isCurrentPage?: boolean;
};

export type BreadcrumbsProps = {
  items: BreadcrumbItem[];
  showHome?: boolean;
  className?: string;
};

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  items,
  showHome = true,
  className = "",
}) => {
  const { t } = useTranslation();
  const label = (name: string) => sectionName(t, name) ?? name;
  const navigate = useNavigate();

  const allItems = showHome
    ? [
        {
          name: t("ui.navigation.home", "Home"),
          url: "/",
          isCurrentPage: false,
        },
        ...items,
      ]
    : items;

  return (
    <div className={`hidden text-sm sm:block ${className}`} data-breadcrumbs>
      <nav aria-label={t("ui.navigation.breadcrumb", "Breadcrumb")}>
        <ol className="flex min-w-0 flex-wrap items-center">
          {allItems.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: two steps may share an address
            <li className="flex items-center" key={`${item.url}-${index}`}>
              {index > 0 && (
                <ChevronRight
                  aria-hidden="true"
                  className="mx-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
                />
              )}

              {item.isCurrentPage ? (
                <span
                  aria-current="page"
                  className="font-medium text-foreground"
                >
                  {index === 0 && showHome ? (
                    <Home aria-hidden="true" className="mr-1 inline h-4 w-4" />
                  ) : null}
                  {label(item.name)}
                </span>
              ) : (
                <button
                  className="flex items-center text-muted-foreground transition-colors hover:text-foreground hover:underline"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate({ to: item.url as string });
                  }}
                  type="button"
                >
                  {index === 0 && showHome ? (
                    <Home
                      aria-hidden="true"
                      className="mr-1 h-4 w-4 shrink-0"
                    />
                  ) : null}
                  <span>{label(item.name)}</span>
                </button>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
};
