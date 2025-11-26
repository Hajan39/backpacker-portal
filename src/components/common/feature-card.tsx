import type { ReactNode } from "react";

export type FeatureCardProps = {
  icon: ReactNode;
  title: string;
  description: string;
  iconBgColor?: string; // e.g., "bg-amber-50", "bg-blue-50"
  iconColor?: string; // e.g., "text-amber-600", "text-blue-600"
  variant?: "default" | "compact"; // compact for smaller cards
};

export const FeatureCard: React.FC<FeatureCardProps> = ({
  icon,
  title,
  description,
  iconBgColor = "bg-amber-50",
  iconColor = "text-amber-600",
  variant = "default",
}) => {
  const iconSize = variant === "compact" ? "h-12 w-12" : "h-16 w-16";
  const titleSize = variant === "compact" ? "text-lg" : "text-xl";

  return (
    <div className="group rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-amber-300 hover:shadow-md">
      <div
        className={`mb-4 flex ${iconSize} items-center justify-center rounded-full ${iconBgColor} ${iconColor}`}
      >
        {icon}
      </div>
      <h3 className={`mb-3 font-semibold ${titleSize} text-slate-800`}>
        {title}
      </h3>
      <p className="text-slate-600 text-sm leading-relaxed">{description}</p>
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
    <section className="bg-white py-20">
      <div className="container mx-auto px-4">
        {title && (
          <div className="mb-12 text-center">
            <h2 className="mb-4 font-bold text-4xl text-slate-800">{title}</h2>
            {subtitle && (
              <p className="mx-auto max-w-2xl text-slate-600 text-xl">
                {subtitle}
              </p>
            )}
          </div>
        )}

        <div className={`grid gap-6 ${gridCols[columns]}`}>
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
