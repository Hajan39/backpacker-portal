import { useRouter } from "@tanstack/react-router";
import { BookOpen, Briefcase, Package, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  globalSearch,
  type SearchResult,
} from "@/services/search/search-service";
import { jobSearchHref } from "@/utils/job-search";

const TYPE_ICON = {
  listing: Package,
  job: Briefcase,
  travel_log: BookOpen,
} as const;

export function GlobalSearch({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const placeholder = t(
    "search.placeholder",
    "Search jobs, listings, travel logs..."
  );
  const typeLabels = {
    listing: t("search.types.listing", "Listing"),
    job: t("search.types.job", "Job"),
    travel_log: t("search.types.travelLog", "Travel log"),
  } as const;

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    if (query.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await globalSearch(query);
        setResults(res);
        setOpen(true);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const goTo = (url: string) => {
    setOpen(false);
    setQuery("");
    router.history.push(url);
  };

  const searchAllJobs = () => goTo(jobSearchHref({ q: query.trim() }));

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
        <input
          aria-label={placeholder}
          className="h-9 w-full rounded-md border border-gray-200 bg-white py-1 pr-8 pl-9 text-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && query.trim()) {
              searchAllJobs();
            }
          }}
          placeholder={placeholder}
          ref={inputRef}
          type="search"
          value={query}
        />
        {query && (
          <button
            aria-label={t("search.clear", "Clear search")}
            className="absolute right-2 p-0.5 text-gray-400 hover:text-gray-600"
            onClick={handleClear}
            type="button"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1 w-full min-w-[320px] rounded-md border border-gray-200 bg-white shadow-lg">
          {loading && (
            <div className="px-4 py-3 text-center text-gray-500 text-sm">
              {t("search.searching", "Searching...")}
            </div>
          )}
          {!loading && results.length === 0 && query.length >= 2 && (
            <div className="px-4 py-3 text-center text-gray-500 text-sm">
              {t("search.noResults", "No results")}
            </div>
          )}
          {!loading && results.length > 0 && (
            <ul className="max-h-80 overflow-auto py-1">
              {results.map((result) => {
                const Icon = TYPE_ICON[result.type];
                return (
                  <li key={`${result.type}-${result.id}`}>
                    <button
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50"
                      onClick={() => goTo(result.url)}
                      type="button"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-gray-400" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-gray-900 text-sm">
                          {result.title}
                        </p>
                        {result.subtitle && (
                          <p className="truncate text-gray-500 text-xs">
                            {result.subtitle}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-gray-500 text-xs">
                        {typeLabels[result.type]}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {!loading && (
            <button
              className="w-full border-gray-100 border-t px-4 py-3 text-left font-medium text-primary-800 text-sm hover:bg-gray-50"
              onClick={searchAllJobs}
              type="button"
            >
              {t("search.allJobs", "All jobs matching “{{q}}”", {
                q: query.trim(),
              })}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
