import { useQueries, useQuery } from "@tanstack/react-query";
import { Search, UserPlus, X } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/auth/auth-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { UserService } from "@/services/user/user-service";
import type { UserProfile } from "@/types/user";

const MIN_SEARCH = 2;
const SEARCH_DELAY_MS = 300;
const MAX_RESULTS = 6;

type PlanParticipantsProps = {
  ids: string[];
  /** Omit to show the list only. */
  onChange?: (ids: string[]) => void | Promise<void>;
  actions?: (id: string) => ReactNode;
};

const nameOf = (profile?: UserProfile | null): string =>
  profile?.display_name || profile?.name || "…";

/**
 * Who is on a travel plan. People are found by their name among the visible
 * members, so nobody's e-mail address is typed in or shown.
 */
export function PlanParticipants({
  ids,
  onChange,
  actions,
}: PlanParticipantsProps) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const searchId = useId();
  const [term, setTerm] = useState("");
  const search = useDebouncedValue(term.trim(), SEARCH_DELAY_MS);

  const profiles = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["participant", id],
      queryFn: () => UserService.getProfile(id),
    })),
  });
  const { data: found = [], isSuccess } = useQuery({
    queryKey: ["member-search", search],
    queryFn: () => UserService.searchProfiles(search, MAX_RESULTS),
    enabled: Boolean(onChange) && search.length >= MIN_SEARCH,
  });
  const candidates = found.filter(
    ({ id }) => id !== currentUser?.id && !ids.includes(id)
  );

  return (
    <div className="space-y-3">
      {onChange && (
        <div>
          <label className="sr-only" htmlFor={searchId}>
            {t("travel.participantSearch.label", "Add a member by name")}
          </label>
          <div className="relative">
            <Search
              aria-hidden
              className="-translate-y-1/2 absolute top-1/2 left-3 h-4 w-4 text-gray-500"
            />
            <Input
              autoComplete="off"
              className="pl-9"
              id={searchId}
              onChange={(event) => setTerm(event.target.value)}
              onKeyDown={(event) => {
                // Do not submit the plan while looking for somebody.
                if (event.key === "Enter") {
                  event.preventDefault();
                }
              }}
              placeholder={t(
                "travel.participantSearch.label",
                "Add a member by name"
              )}
              type="search"
              value={term}
            />
          </div>
          {search.length >= MIN_SEARCH && isSuccess && (
            <ul className="mt-2 space-y-1">
              {candidates.length === 0 && (
                <li className="px-3 py-2 text-gray-600 text-sm">
                  {t("travel.participantSearch.none", "Nobody found")}
                </li>
              )}
              {candidates.map((profile) => (
                <li key={profile.id}>
                  <button
                    className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-gray-100"
                    onClick={() => {
                      setTerm("");
                      void onChange([...ids, profile.id]);
                    }}
                    type="button"
                  >
                    <UserPlus
                      aria-hidden
                      className="h-4 w-4 text-primary-600"
                    />
                    {nameOf(profile)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {ids.length === 0 && !onChange && (
        <p className="text-gray-600 text-sm">
          {t("travel.participantSearch.empty", "No participants yet")}
        </p>
      )}
      <ul className="space-y-2">
        {ids.map((id, index) => {
          const name = nameOf(profiles[index]?.data);
          return (
            <li
              className="flex items-center justify-between gap-2 rounded-md bg-gray-50 px-3 py-2 text-sm"
              key={id}
            >
              <span className="wrap-anywhere min-w-0">{name}</span>
              <span className="flex shrink-0 items-center gap-1">
                {actions?.(id)}
                {onChange && (
                  <Button
                    aria-label={`${t("travel.participantSearch.remove", "Remove")} ${name}`}
                    onClick={() =>
                      onChange(ids.filter((other) => other !== id))
                    }
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
