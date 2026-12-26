import type { LucideIcon } from "lucide-react";
import type React from "react";
import type { ReactNode } from "react";

type PageLayoutProps = {
  children: ReactNode;
  title?: string;
  description?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
  className?: string;
  useHeroMode?: boolean;
  /** Next to the title in hero mode, for example a button that adds something. */
  action?: ReactNode;
  heroBadge?: string;
  /** Not drawn any more: the heading of a page is quiet. */
  heroAnimatedIcons?: Array<{
    icon: LucideIcon;
    position: string;
    animation: string;
  }>;
};

export const PageLayout: React.FC<PageLayoutProps> = ({
  children,
  title,
  description,
  maxWidth = "2xl",
  className = "",
  useHeroMode = false,
  action,
  heroBadge,
}) => {
  const maxWidthClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-4xl",
    xl: "max-w-6xl",
    "2xl": "max-w-7xl",
    full: "max-w-none",
  };

  if (useHeroMode) {
    return (
      <div
        className={`min-h-screen bg-page-wash pt-4 pb-8 sm:pt-8 ${className}`}
      >
        <div
          className={`mx-auto px-4 sm:px-6 lg:px-8 ${maxWidthClasses[maxWidth]}`}
        >
          <div className="mb-4 sm:mb-6">
            {heroBadge && (
              <p className="mb-3 hidden w-fit rounded-full bg-muted px-3 py-1 font-medium text-muted-foreground text-xs sm:block">
                {heroBadge}
              </p>
            )}
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2">
              {title && (
                <h1 className="max-w-full flex-1 break-words font-semibold text-2xl text-foreground sm:text-3xl">
                  {title}
                </h1>
              )}
              {action && <div className="shrink-0">{action}</div>}
            </div>
            {description && (
              <p className="mt-1 hidden max-w-2xl text-muted-foreground sm:block">
                {description}
              </p>
            )}
          </div>
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-page-wash py-4 sm:py-8 ${className}`}>
      <div
        className={`mx-auto px-4 sm:px-6 lg:px-8 ${maxWidthClasses[maxWidth]}`}
      >
        {(title || description) && (
          <div className="mb-4 sm:mb-6">
            {title && (
              <h1 className="font-semibold text-2xl text-foreground sm:text-3xl">
                {title}
              </h1>
            )}
            {description && (
              <p className="mt-1 text-muted-foreground text-sm sm:text-base">
                {description}
              </p>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
};
