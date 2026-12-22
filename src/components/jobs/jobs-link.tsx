import { useRouter } from "@tanstack/react-router";
import type React from "react";
import { type JobSearch, jobSearchHref } from "@/utils/job-search";

type JobsLinkProps = Omit<React.ComponentProps<"a">, "href"> & {
  search: JobSearch;
};

/** A real link to the filtered jobs list, navigating inside the app. */
export function JobsLink({ search, onClick, ...props }: JobsLinkProps) {
  const router = useRouter();
  const href = jobSearchHref(search);

  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        const modified =
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey;
        if (!(event.defaultPrevented || modified)) {
          event.preventDefault();
          router.history.push(href);
        }
      }}
    />
  );
}
