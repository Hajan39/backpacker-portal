import { useRouter } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { type FormEvent, type Ref, useState } from "react";
import { useTranslation } from "react-i18next";
import { CountrySelect } from "@/components/jobs/job-filters";
import { Button } from "@/components/ui/button";
import { useJobFacets } from "@/hooks/use-job-facets";
import { bootQuery } from "@/utils/boot-screen";
import { jobSearchHref } from "@/utils/job-search";

/** Keyword and country, leading to the list of jobs. */
export function JobSearchForm({
  inputRef,
}: {
  inputRef?: Ref<HTMLInputElement>;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: facets } = useJobFacets();
  const [country, setCountry] = useState("");
  const [typed] = useState(bootQuery);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    router.history.push(jobSearchHref({ q, country }));
  };

  return (
    <form
      className="mt-6 flex max-w-3xl flex-wrap gap-2 rounded-xl border border-border bg-card p-2 shadow-lg sm:flex-nowrap sm:items-center"
      onSubmit={handleSearch}
    >
      <label className="flex min-h-12 min-w-0 flex-1 basis-full items-center gap-2 rounded-lg px-2 focus-within:ring-2 focus-within:ring-ring sm:basis-0">
        <Search
          aria-hidden="true"
          className="size-5 shrink-0 text-muted-foreground"
        />
        <input
          aria-label={t("homepage.hero.searchLabel", "Search jobs")}
          className="h-12 min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
          defaultValue={typed}
          name="q"
          placeholder={t(
            "homepage.hero.keywordPlaceholder",
            "Job, company or place"
          )}
          ref={inputRef}
          type="search"
        />
      </label>
      <CountrySelect
        className="h-12 flex-1 sm:w-56 sm:flex-none md:h-12"
        facets={facets}
        onChange={setCountry}
        value={country}
      />
      <Button className="shrink-0 px-6 text-base" size="lg" type="submit">
        {t("homepage.hero.searchButton", "Search jobs")}
      </Button>
    </form>
  );
}
