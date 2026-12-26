import type { ReactNode } from "react";

export type FeatureCardProps = {
  icon: ReactNode;
  title: string;
  description: string;
  iconBgColor?: string; // e.g., "bg-primary-soft", "bg-info-soft"
  iconColor?: string; // e.g., "text-primary-text", "text-primary"
  variant?: "default" | "compact"; // compact for smaller cards
};

export const FeatureCard: React.FC<FeatureCardProps> = ({
  icon,
  title,
  description,
  iconBgColor = "bg-primary-soft",
  iconColor = "text-primary-text",
  variant = "default",
}) => {
  const iconSize = variant === "compact" ? "size-10" : "size-11";
  const titleSize = variant === "compact" ? "text-lg" : "text-xl";

  return (
    <div className="group rounded-xl border border-border bg-card p-4 shadow-xs max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:gap-x-3 sm:p-6">
      <div
        className={`flex max-sm:row-span-2 sm:mb-4 ${iconSize} items-center justify-center rounded-lg ${iconBgColor} ${iconColor}`}
      >
        {icon}
      </div>
      <h3 className={`mb-1 font-semibold ${titleSize} text-foreground`}>
        {title}
      </h3>
      <p className="text-muted-foreground text-sm leading-relaxed">
        {description}
      </p>
    </div>
  );
};

export type FeatureGridProps = {
  features: Array<{
    icon: ReactNode;
    title: string;
    description: string;
    iconBgColor?: string;
    iconColor?: string;
  }>;
  columns?: 2 | 3 | 4;
  variant?: "default" | "compact";
  title?: string;
  subtitle?: string;
};

export const FeatureGrid: React.FC<FeatureGridProps> = ({
  features,
  columns = 3,
  variant = "default",
  title,
  subtitle,
}) => {
  const gridCols = {
    2: "md:grid-cols-2",
    3: "md:grid-cols-2 lg:grid-cols-3",
    4: "md:grid-cols-2 lg:grid-cols-4",
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        {title && (
          <div className="mb-5">
            <h2 className="mb-1 font-semibold text-2xl text-foreground">
              {title}
            </h2>
            {subtitle && (
              <p className="max-w-2xl text-base text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
        )}

        <div className={`grid gap-3 sm:gap-4 ${gridCols[columns]}`}>
          {features.map((feature) => (
            <FeatureCard
              description={feature.description}
              icon={feature.icon}
              iconBgColor={feature.iconBgColor}
              iconColor={feature.iconColor}
              key={feature.title}
              title={feature.title}
              variant={variant}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
