import { useLocation, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type JobSearch,
  jobSearchHref,
  parseJobSearch,
} from "@/utils/job-search";

const TYPING_DEBOUNCE_MS = 400;

/** The jobs filters, read from and written to the URL. */
export function useJobSearch() {
  const router = useRouter();
  const searchStr = useLocation({ select: (location) => location.searchStr });
  const search = useMemo(() => parseJobSearch(searchStr), [searchStr]);

  const update = useCallback(
    (patch: JobSearch) => {
      const current = parseJobSearch(window.location.search);
      router.history.replace(jobSearchHref({ ...current, ...patch }));
    },
    [router]
  );

  return { search, update };
}

/**
 * A text box bound to a URL value: keeps what is typed, commits it shortly
 * after typing stops and follows outside changes (back button, "clear all").
 */
export function useDebouncedText(
  value: string,
  commit: (next: string) => void
) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const committed = useRef(value);

  useEffect(() => {
    if (value !== committed.current) {
      clearTimeout(timer.current);
      committed.current = value;
      setDraft(value);
    }
  }, [value]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flush = (next: string) => {
    clearTimeout(timer.current);
    committed.current = next.trim();
    commit(next.trim());
  };

  const onChange = (next: string) => {
    setDraft(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flush(next), TYPING_DEBOUNCE_MS);
  };

  return { draft, onChange, flush: () => flush(draft) };
}
