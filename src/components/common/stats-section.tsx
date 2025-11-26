import type { ReactNode } from "react";

export type StatItemProps = {
  icon: ReactNode;
  value: string;
  label: string;
  iconColor?: string;
};

export const StatItem: React.FC<StatItemProps> = ({
  icon,
  value,
  label,
  iconColor = "text-amber-600",
}) => (
  <div className="text-center">
    <div className={`mb-3 flex justify-center ${iconColor}`}>{icon}</div>
    <div className="mb-2 font-bold text-4xl text-slate-800">{value}</div>
    <div className="text-slate-600">{label}</div>
  </div>
);

export type StatsSectionProps = {
  stats: Array<{
    icon: ReactNode;
    value: string;
    label: string;
    iconColor?: string;
  }>;
  title?: string;
  subtitle?: string;
  backgroundColor?: string; // e.g., "bg-slate-50", "bg-white"
};

export const StatsSection: React.FC<StatsSectionProps> = ({
  stats,
  title,
  subtitle,
  backgroundColor = "bg-slate-50",
}) => (
  <section className={`${backgroundColor} py-20`}>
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

      <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
        {stats.map((stat) => (
          <StatItem
            icon={stat.icon}
            iconColor={stat.iconColor}
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </div>
    </div>
  </section>
);
