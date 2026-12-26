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
  heroAnimatedIcons,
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
      <div className={`min-h-screen max-sm:bg-muted ${className}`}>
        {/* Dark on large screens; a phone gets just the title. */}
        <div className="relative overflow-hidden px-4 pt-4 sm:bg-linear-to-br sm:from-night-soft sm:to-night sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          {/* Animated Icons */}
          {heroAnimatedIcons?.map((item, index) => {
            const Icon = item.icon;
            return (
              <Icon
                className={`absolute hidden size-8 text-white/10 sm:block ${item.position} ${item.animation}`}
                key={`${item.position}-${item.animation}-${index}`}
              />
            );
          })}

          {/* Content */}
          <div className={`relative mx-auto ${maxWidthClasses[maxWidth]}`}>
            {heroBadge && (
              <div className="mb-4 hidden rounded-full bg-white/10 px-4 py-1.5 font-medium text-night-primary text-sm backdrop-blur-sm sm:inline-block">
                {heroBadge}
              </div>
            )}
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:mb-4">
              {title && (
                <h1 className="max-w-full flex-1 break-words font-bold text-2xl text-foreground sm:text-4xl sm:text-white md:text-5xl">
                  {title}
                </h1>
              )}
              {action && <div className="shrink-0">{action}</div>}
            </div>
            {description && (
              <p className="hidden max-w-2xl text-base text-night-muted sm:block md:text-xl">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-muted">
          <div
            className={`mx-auto px-4 py-4 sm:px-6 sm:py-8 lg:px-8 ${maxWidthClasses[maxWidth]}`}
          >
            {children}
          </div>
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
          <div className="mb-4 sm:mb-8">
            {title && (
              <h1 className="font-bold text-2xl text-foreground sm:mb-4 sm:text-3xl sm:text-primary">
                {title}
              </h1>
            )}
            {description && (
              <p className="mt-1 text-muted-foreground text-sm sm:text-lg sm:text-primary">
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
