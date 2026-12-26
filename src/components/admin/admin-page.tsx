import type { ReactNode } from "react";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { AdminNav } from "./admin-nav";

type AdminPageProps = { title: string; intro?: string; children: ReactNode };

export const AdminPage = ({ title, intro, children }: AdminPageProps) => (
  <div lang="cs">
    <PageLayout maxWidth="xl" title={title}>
      <SEOHead description={title} noIndex={true} title={title} />
      <AdminNav />
      {intro && <p className="mb-6 max-w-3xl text-foreground">{intro}</p>}
      {children}
    </PageLayout>
  </div>
);

type ChoicesProps<T extends string> = {
  label: string;
  names: Record<T, string>;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
};

export const Choices = <T extends string>({
  label,
  names,
  options,
  value,
  onChange,
}: ChoicesProps<T>) => (
  // biome-ignore lint/a11y/useSemanticElements: a fieldset cannot be a flex row in every browser
  <div aria-label={label} className="flex flex-wrap gap-2" role="group">
    {options.map((option) => (
      <Button
        aria-pressed={value === option}
        key={option}
        onClick={() => onChange(option)}
        type="button"
        variant={value === option ? "primary" : "outline"}
      >
        {names[option]}
      </Button>
    ))}
  </div>
);

type StateProps = {
  query: { isPending: boolean; isError: boolean };
  empty: boolean;
};

export const ListState = ({ query, empty }: StateProps) => {
  if (query.isPending) {
    return <LoadingSpinner />;
  }
  if (query.isError) {
    return (
      <p className="text-danger" role="alert">
        Načtení se nepovedlo. Zkuste to znovu.
      </p>
    );
  }
  return empty ? <p>Nic tu není.</p> : null;
};

type PagerProps = {
  page: number;
  size: number;
  total: number;
  onChange: (page: number) => void;
};

export const Pager = ({ page, size, total, onChange }: PagerProps) =>
  total > size || page > 0 ? (
    <nav aria-label="Stránky" className="mt-6 flex items-center gap-3">
      <Button
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        type="button"
        variant="outline"
      >
        Novější
      </Button>
      <span className="text-sm">
        Strana {page + 1} z {Math.max(1, Math.ceil(total / size))}
      </span>
      <Button
        disabled={(page + 1) * size >= total}
        onClick={() => onChange(page + 1)}
        type="button"
        variant="outline"
      >
        Starší
      </Button>
    </nav>
  ) : null;
