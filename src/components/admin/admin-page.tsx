import { Inbox, TriangleAlert } from "lucide-react";
import { type ReactNode, useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";
import { AdminNav } from "./admin-nav";
import { Field } from "./field";

type AdminPageProps = {
  title: string;
  /** One sentence, only where something would go wrong without it. */
  intro?: string;
  /** What the page adds or does as a whole, next to its heading. */
  action?: ReactNode;
  /** Search and filters, always between the heading and the list. */
  filters?: ReactNode;
  children: ReactNode;
};

export const AdminPage = ({
  title,
  intro,
  action,
  filters,
  children,
}: AdminPageProps) => (
  <div lang="cs">
    <PageLayout>
      <SEOHead description={title} noIndex={true} title={title} />
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-8">
        <AdminNav />
        <div className="min-w-0 grow">
          <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-3">
            <h1 className="font-semibold text-2xl text-foreground sm:text-3xl">
              {title}
            </h1>
            {action}
          </div>
          {intro && (
            <p className="mb-4 max-w-3xl text-muted-foreground text-sm">
              {intro}
            </p>
          )}
          {filters && <div className="mb-4 space-y-3">{filters}</div>}
          {children}
        </div>
      </div>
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
  // Five Czech words do not fit on one line of a phone.
  <Segmented aria-label={label} className="flex-wrap" role="group">
    {options.map((option) => (
      <SegmentedItem
        aria-pressed={value === option}
        key={option}
        onClick={() => onChange(option)}
      >
        {names[option]}
      </SegmentedItem>
    ))}
  </Segmented>
);

type SearchFormProps = {
  label: string;
  maxLength?: number;
  onSearch: (text: string) => void;
  /** Another field in the same row. */
  children?: ReactNode;
};

export function SearchForm({
  label,
  maxLength = 100,
  onSearch,
  children,
}: SearchFormProps) {
  const [typed, setTyped] = useState("");
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(typed.trim());
      }}
    >
      {children}
      <div className="flex min-w-0 grow items-end gap-2 sm:max-w-md">
        <Field className="min-w-0 grow" label={label}>
          {(id) => (
            <Input
              id={id}
              maxLength={maxLength}
              onChange={(event) => setTyped(event.target.value)}
              type="search"
              value={typed}
            />
          )}
        </Field>
        <Button type="submit" variant="outline">
          Hledat
        </Button>
      </div>
    </form>
  );
}

type StateProps = {
  query: { isPending: boolean; isError: boolean; refetch: () => unknown };
  empty: boolean;
  /** What an empty list means here. */
  text?: string;
};

export const ListState = ({
  query,
  empty,
  text = "Nic tu není",
}: StateProps) => {
  if (query.isPending) {
    return <LoadingSpinner />;
  }
  if (query.isError) {
    return (
      <div role="alert">
        <EmptyState
          action={{ label: "Zkusit znovu", onClick: () => query.refetch() }}
          icon={TriangleAlert}
          title="Načtení se nepovedlo"
        />
      </div>
    );
  }
  return empty ? <EmptyState icon={Inbox} title={text} /> : null;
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
