import { useAuth } from "@contexts/auth/auth-context";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import {
  BookOpen,
  Briefcase,
  CircleHelp,
  Heart,
  Home,
  Info,
  LogIn,
  LogOut,
  type LucideIcon,
  MapPinned,
  MessageSquare,
  Bell as NotificationIcon,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  UserPlus,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { requestAuth } from "@/components/layout/auth-events";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useLeaveMemberPage } from "@/hooks/use-leave-member-page";
import {
  globalSearch,
  type SearchResult,
} from "@/services/search/search-service";
import { enabledFeatures } from "@/settings/features";
import { jobSearchHref } from "@/utils/job-search";

const RESULT_ICONS: Record<SearchResult["type"], LucideIcon> = {
  job: Briefcase,
  listing: ShoppingBag,
  travel_log: BookOpen,
};
const SEARCH_DEBOUNCE_MS = 250;

// Custom event the header (or anything) can dispatch to open the palette.
export const OPEN_COMMAND_PALETTE_EVENT = "open-command-palette";

type TFn = (key: string, fallback: string) => string;

export type CommandActionItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  /** Opens the sign-in or sign-up dialog in the header instead of navigating. */
  authAction?: "login" | "register";
  action?: "logout";
  keywords?: string[];
};

export type CommandGroupData = {
  id: string;
  heading: string;
  items: CommandActionItem[];
};

/**
 * Pure list of palette commands for the given auth state. Kept separate from
 * rendering so it can be unit-tested.
 */
export function getCommandGroups(
  isAuthenticated: boolean,
  t: TFn
): CommandGroupData[] {
  const groups: CommandGroupData[] = [
    {
      id: "navigate",
      heading: t("commandPalette.navigate", "Navigate"),
      items: [
        {
          id: "home",
          label: t("commandPalette.home", "Home"),
          icon: Home,
          to: "/",
        },
        {
          id: "jobs",
          label: t("commandPalette.jobs", "Jobs"),
          icon: Briefcase,
          to: "/marketplace/jobs",
          keywords: ["work", "employment"],
        },
        {
          id: "saved",
          label: t("commandPalette.saved", "Saved jobs"),
          icon: Heart,
          to: "/saved",
          keywords: ["saved", "bookmarks", "favorites"],
        },
        {
          id: "guides",
          label: t("commandPalette.guides", "Working holiday guides"),
          icon: BookOpen,
          to: "/guides",
          keywords: ["visa"],
        },
        {
          id: "marketplace",
          label: t("commandPalette.marketplace", "Marketplace"),
          icon: ShoppingBag,
          to: "/marketplace/listings",
          keywords: ["listings", "vehicles", "gear", "buy", "sell"],
        },
        {
          id: "travel",
          label: t("commandPalette.travel", "Travel plans"),
          icon: MapPinned,
          to: "/travel",
        },
        {
          id: "travel-logs",
          label: t("commandPalette.travelLogs", "Travel logs"),
          icon: BookOpen,
          to: "/travel-logs",
          keywords: ["stories", "diary"],
        },
        {
          id: "community",
          label: t("commandPalette.community", "Community"),
          icon: Users,
          to: "/community",
        },
        // The stories are the travel logs above.
        ...enabledFeatures()
          .filter(({ id }) => id !== "stories")
          .map(({ id, path, icon }) => ({
            id,
            label: t(`areaLinks.${id}`, id),
            icon,
            to: path,
          })),
      ],
    },
  ];

  if (isAuthenticated) {
    groups.push({
      id: "account",
      heading: t("commandPalette.account", "Account"),
      items: [
        {
          id: "post-job",
          label: t("commandPalette.postJob", "Post a job"),
          icon: Plus,
          to: "/me/jobs/create",
          keywords: ["create", "new", "offer"],
        },
        {
          id: "my-jobs",
          label: t("commandPalette.myJobs", "My jobs"),
          icon: Briefcase,
          to: "/me/jobs",
        },
        {
          id: "my-listings",
          label: t("commandPalette.myListings", "My listings"),
          icon: ShoppingBag,
          to: "/me/listings",
        },
        {
          id: "my-travel",
          label: t("commandPalette.myTravel", "My travel plans"),
          icon: MapPinned,
          to: "/me/travel",
        },
        {
          id: "favorites",
          label: t("commandPalette.favorites", "Favorites"),
          icon: Heart,
          to: "/me/favorites",
          keywords: ["saved", "bookmarks"],
        },
        {
          id: "messages",
          label: t("commandPalette.messages", "Messages"),
          icon: MessageSquare,
          to: "/me/messages",
        },
        {
          id: "notifications",
          label: t("commandPalette.notifications", "Notifications"),
          icon: NotificationIcon,
          to: "/me/notifications",
        },
        {
          id: "settings",
          label: t("commandPalette.settings", "Settings"),
          icon: Settings,
          to: "/me/settings",
        },
        {
          id: "logout",
          label: t("commandPalette.logout", "Log out"),
          icon: LogOut,
          action: "logout",
        },
      ],
    });
  } else {
    groups.push({
      id: "guest",
      heading: t("commandPalette.account", "Account"),
      items: [
        {
          id: "login",
          label: t("commandPalette.signIn", "Sign in"),
          icon: LogIn,
          authAction: "login",
        },
        {
          id: "register",
          label: t("commandPalette.signUp", "Sign up"),
          icon: UserPlus,
          authAction: "register",
        },
      ],
    });
  }

  groups.push({
    id: "help",
    heading: t("commandPalette.help", "Help"),
    items: [
      {
        id: "about",
        label: t("commandPalette.about", "About"),
        icon: Info,
        to: "/info/about",
      },
      {
        id: "faq",
        label: t("faq.heading", "FAQ"),
        icon: CircleHelp,
        to: "/faq",
      },
      {
        id: "feedback",
        label: t("commandPalette.feedback", "Send feedback"),
        icon: MessageSquare,
        to: "/feedback",
      },
    ],
  });

  return groups;
}

/**
 * Global command palette (⌘K / Ctrl+K) for fast navigation and quick actions.
 * Mounted once at the app root; also opens on the OPEN_COMMAND_PALETTE_EVENT.
 */
export function CommandPalette() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const router = useRouter();
  const { currentUser, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wanted = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const search = useQuery({
    queryKey: ["global-search", wanted],
    queryFn: () => globalSearch(wanted),
    enabled: open && wanted.length >= 2,
  });
  // What was found for other words does not belong under these.
  const current = query.trim().length >= 2 && query.trim() === wanted;
  const results = (current && search.data) || [];
  // The list counts only what its own filter matched, not what the search found.
  const nothingFound =
    query.trim().length < 2 ||
    (current && search.isSuccess && results.length === 0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
    };
  }, []);

  // Reset transient state when the palette closes.
  useEffect(() => {
    if (!open) {
      setQuery("");
    }
  }, [open]);

  const groups = getCommandGroups(!!currentUser, t);

  const leaveMemberPage = useLeaveMemberPage();
  const runItem = (item: CommandActionItem) => {
    setOpen(false);
    if (item.action === "logout") {
      void logout().then(leaveMemberPage);
      return;
    }
    if (item.authAction) {
      requestAuth({ mode: item.authAction });
    }
    if (item.to) {
      navigate({ to: item.to as never });
    }
  };

  const goTo = (url: string) => {
    setOpen(false);
    router.history.push(url);
  };

  return (
    <CommandDialog onOpenChange={setOpen} open={open}>
      <CommandInput
        onValueChange={setQuery}
        placeholder={t("commandPalette.placeholder", "Search or jump to…")}
        value={query}
      />
      <CommandList>
        {nothingFound && (
          <CommandEmpty>
            {t("commandPalette.empty", "No results found.")}
          </CommandEmpty>
        )}
        {current && search.isError && (
          <p className="px-3 py-2 text-danger text-sm" role="alert">
            {t("error.loadFailed")}
          </p>
        )}
        {results.length > 0 && (
          // The database chose these: the filter of the list must not hide them.
          <CommandGroup
            forceMount
            heading={t("commandPalette.results", "Results")}
          >
            {results.map((result) => {
              const Icon = RESULT_ICONS[result.type];
              return (
                <CommandItem
                  forceMount
                  key={`${result.type}-${result.id}`}
                  onSelect={() => goTo(result.url)}
                  value={`result-${result.type}-${result.id}`}
                >
                  <Icon className="mr-2 text-muted-foreground" />
                  <div className="flex flex-col">
                    <span>{result.title}</span>
                    {result.subtitle && (
                      <span className="text-muted-foreground text-xs">
                        {result.subtitle}
                      </span>
                    )}
                  </div>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}
        {query.trim().length >= 2 && (
          <CommandGroup forceMount heading={t("commandPalette.jobs", "Jobs")}>
            <CommandItem
              forceMount
              onSelect={() => goTo(jobSearchHref({ q: query.trim() }))}
              value="search-all-jobs"
            >
              <Search className="mr-2 text-muted-foreground" />
              <span>
                {t("search.allJobs", "All jobs matching “{{q}}”", {
                  q: query.trim(),
                })}
              </span>
            </CommandItem>
          </CommandGroup>
        )}
        {groups.map((group, index) => (
          <div key={group.id}>
            {(index > 0 || results.length > 0) && <CommandSeparator />}
            <CommandGroup heading={group.heading}>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem
                    key={item.id}
                    keywords={item.keywords}
                    onSelect={() => runItem(item)}
                    value={`${item.label} ${item.id}`}
                  >
                    <Icon className="mr-2 text-muted-foreground" />
                    <span>{item.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </div>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
