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
  backgroundImage = "/images/backpacker.webp",
  animatedIcons = [],
  children,
  actions,
  compact = false,
}) => {
  return (
    <section className="relative overflow-hidden bg-slate-800">
      {/* Background image with overlay */}
      <div className="absolute inset-0">
        <img
          alt=""
          className="h-full w-full object-cover opacity-30"
          height={1080}
          src={backgroundImage}
          width={1920}
        />
        <div className="absolute inset-0 bg-slate-800/75" />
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
      <div
        className={
          compact
            ? "relative z-20 px-4 py-8 sm:py-10 md:py-12"
            : "relative z-20 px-4 py-12 sm:py-16 md:py-24"
        }
      >
        <div className="container mx-auto max-w-4xl text-center">
          {badge && (
            <div className="mb-4 inline-block rounded-full bg-amber-500/20 px-4 py-1.5 backdrop-blur-sm sm:mb-6 sm:px-6 sm:py-2">
              <span className="font-semibold text-amber-300 text-xs uppercase tracking-wide sm:text-sm">
                {badge}
              </span>
            </div>
          )}

          <h1
            className={
              compact
                ? "mb-3 font-bold text-3xl text-white sm:text-4xl md:text-5xl"
                : "mb-4 font-bold text-3xl text-white sm:mb-6 sm:text-4xl md:text-5xl lg:text-7xl"
            }
          >
            {title}
          </h1>

          {subtitle && (
            <p className="mb-3 font-semibold text-amber-300 text-lg sm:mb-4 sm:text-xl md:text-2xl lg:text-3xl">
              {subtitle}
            </p>
          )}

          {description && (
            <p
              className={
                compact
                  ? "mx-auto max-w-2xl text-slate-200 text-sm leading-relaxed sm:text-lg"
                  : "mx-auto mb-6 max-w-2xl text-slate-200 text-sm leading-relaxed sm:mb-8 sm:text-lg md:text-xl"
              }
            >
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
