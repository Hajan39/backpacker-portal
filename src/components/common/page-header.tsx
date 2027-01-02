import type * as React from "react";

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  badge?: string;
  description?: React.ReactNode;
  /** Buttons under the description. */
  actions?: React.ReactNode;
  children?: React.ReactNode;
};

/** The heading of a page: light and low, so that the content comes first. */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  badge,
  description,
  actions,
  children,
}) => (
  <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-8 lg:px-8">
    {badge && (
      <span className="mb-3 hidden rounded-full bg-muted px-3 py-1 font-medium text-muted-foreground text-xs sm:inline-block">
        {badge}
      </span>
    )}
    <h1 className="wrap-anywhere font-semibold text-2xl text-foreground tracking-tight sm:text-3xl">
      {title}
    </h1>
    {subtitle && (
      <p className="mt-1 font-medium text-foreground text-lg">{subtitle}</p>
    )}
    {description && (
      <p className="mt-0.5 max-w-2xl text-muted-foreground text-sm sm:mt-1 sm:text-base">
        {description}
      </p>
    )}
    {actions && <div className="mt-4 flex flex-wrap gap-3">{actions}</div>}
    {children}
  </section>
);
