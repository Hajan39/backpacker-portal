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
      <div className={`min-h-screen ${className}`}>
        {/* Hero Section */}
        <div className="relative overflow-hidden bg-linear-to-br from-slate-800 via-slate-700 to-slate-900 px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          {/* Animated Icons */}
          {heroAnimatedIcons?.map((item, index) => {
            const Icon = item.icon;
            return (
              <Icon
                className={`absolute size-8 text-white/10 ${item.position} ${item.animation}`}
                key={`${item.position}-${item.animation}-${index}`}
              />
            );
          })}

          {/* Content */}
          <div className={`relative mx-auto ${maxWidthClasses[maxWidth]}`}>
            {heroBadge && (
              <div className="mb-3 inline-block rounded-full bg-primary-500/20 px-3 py-1 font-medium text-primary-300 text-xs backdrop-blur-sm sm:mb-4 sm:px-4 sm:py-1.5 sm:text-sm">
                {heroBadge}
              </div>
            )}
            {title && (
              <h1 className="mb-3 font-bold text-2xl text-white sm:mb-4 sm:text-4xl md:text-5xl">
                {title}
              </h1>
            )}
            {description && (
              <p className="max-w-2xl text-slate-300 text-sm sm:text-base md:text-xl">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-gray-50">
          <div
            className={`mx-auto px-4 py-8 sm:px-6 lg:px-8 ${maxWidthClasses[maxWidth]}`}
          >
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen bg-linear-to-br from-gray-50 via-primary-50 to-teal-50 py-8 ${className}`}
    >
      <div
        className={`mx-auto px-4 sm:px-6 lg:px-8 ${maxWidthClasses[maxWidth]}`}
      >
        {(title || description) && (
          <div className="mb-8">
            {title && (
              <h1 className="mb-4 font-bold text-3xl text-primary-800">
                {title}
              </h1>
            )}
            {description && (
              <p className="text-lg text-primary-700">{description}</p>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
};
