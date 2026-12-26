import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type DarkHeroSectionProps = {
  title: string;
  subtitle?: string;
  badge?: string;
  description?: string | ReactNode;
  backgroundImage?: string;
  animatedIcons?: Array<{
    Icon: LucideIcon;
    position: string; // e.g., "top-10 left-10", "bottom-20 right-20"
    animationClass?: string; // e.g., "animate-float", "animate-pulse"
  }>;
  children?: ReactNode;
  actions?: ReactNode; // CTA buttons or other actions
  /** Shorter hero for list pages, so results stay above the fold. */
  compact?: boolean;
};

export const DarkHeroSection: React.FC<DarkHeroSectionProps> = ({
  title,
  subtitle,
  badge,
  description,
  backgroundImage = "/images/mountains.webp",
  animatedIcons = [],
  children,
  actions,
  compact = false,
}) => {
  if (compact) {
    // List pages: a light, quiet header so the results are the first thing
    // people see. The dark hero stays for landing-style pages.
    return (
      <section>
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-12 sm:pb-2 lg:px-8">
          {badge && (
            <span className="mb-3 hidden rounded-full bg-primary px-3 py-1 font-semibold text-primary-foreground text-xs uppercase tracking-wide sm:inline-block">
              {badge}
            </span>
          )}
          <h1 className="font-bold text-2xl text-foreground tracking-tight sm:text-4xl">
            {title}
          </h1>
          {description && (
            <p className="mt-0.5 max-w-2xl text-muted-foreground text-sm sm:mt-1 sm:font-accent sm:text-primary sm:text-xl">
              {description}
            </p>
          )}
          {actions && (
            <div className="mt-4 flex flex-wrap gap-3">{actions}</div>
          )}
          {children}
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden bg-night-soft">
      {/* A photo by the owner of the site, darkened for the text on it */}
      <div className="absolute inset-0">
        <img
          alt=""
          className="h-full w-full object-cover"
          height={768}
          src={backgroundImage}
          width={1024}
        />
        <div className="absolute inset-0 bg-night/80" />
      </div>

      {/* Animated background icons */}
      {animatedIcons.length > 0 && (
        <div className="absolute inset-0 z-10 opacity-10">
          {animatedIcons.map(
            ({ Icon, position, animationClass = "animate-float" }) => (
              <div
                className={`absolute ${position} ${animationClass}`}
                key={`${Icon.name}-${position}`}
              >
                <Icon className="h-16 w-16 text-white" />
              </div>
            )
          )}
        </div>
      )}

      {/* Content */}
      <div className="relative z-20 px-4 py-12 sm:py-16 md:py-24">
        <div className="container mx-auto max-w-4xl text-center">
          {badge && (
            <div className="mb-4 inline-block rounded-full bg-white/10 px-4 py-1.5 backdrop-blur-sm sm:mb-6 sm:px-6 sm:py-2">
              <span className="font-semibold text-night-accent text-xs uppercase tracking-wide sm:text-sm">
                {badge}
              </span>
            </div>
          )}

          <h1 className="mb-4 font-bold text-3xl text-white sm:mb-6 sm:text-4xl md:text-5xl lg:text-7xl">
            {title}
          </h1>

          {subtitle && (
            <p className="mb-3 font-semibold text-lg text-night-accent sm:mb-4 sm:text-xl md:text-2xl lg:text-3xl">
              {subtitle}
            </p>
          )}

          {description && (
            <p className="mx-auto mb-6 max-w-2xl text-night-muted text-sm leading-relaxed sm:mb-8 sm:text-lg md:text-xl">
              {description}
            </p>
          )}

          {actions && (
            <div className="flex flex-wrap justify-center gap-4">{actions}</div>
          )}

          {children}
        </div>
      </div>
    </section>
  );
};
