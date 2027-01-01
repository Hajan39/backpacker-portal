/**
 * The two big lists as plain HTML: a heading, the newest adverts and links to
 * the pages by country and type of work. The app replaces it when it starts.
 */
import {
  CATEGORIES,
  COUNTRIES,
  escapeHtml,
  findJobs,
  isWorthASearchResult,
  PERKS,
  payText,
  placeText,
} from "./_jobs.js";
import { findListings } from "./_listings.js";

/** Which file holds the shell of the page, see scripts/build/boot-screen.ts. */
export const LIST_PAGES = {
  jobs: "/pages/marketplace-jobs.html",
  listings: "/pages/marketplace-listings.html",
} as const;
export type ListPage = keyof typeof LIST_PAGES;

const SHOWN = 30;
const MAIN_COUNTRIES = [
  "new-zealand",
  "australia",
  "canada",
  "united-kingdom",
  "united-states",
];
const MAIN_PERKS = ["accommodation", "working-holiday", "seasonal", "ski"];

type Row = { href: string; label: string; note?: string };

const rows = (items: Row[]) =>
  `<ul class="grid gap-3">${items
    .map(
      ({ href, label, note }) =>
        `<li class="rounded-xl border border-border bg-card p-4"><a class="font-semibold text-foreground" href="${escapeHtml(href)}">${escapeHtml(label)}</a>${note ? `<p class="text-muted-foreground text-sm">${escapeHtml(note)}</p>` : ""}</li>`
    )
    .join("")}</ul>`;

// The text is English: whoever reads the site in another language waits for it.
/** Its hash is in routes.json: a changed script needs a new one. */
const ENGLISH_ONLY = `<script>try{/^en/.test(localStorage.getItem("i18nextLng")||navigator.language||"en")||document.getElementById("list").remove()}catch(e){}</script>`;

/** Looks like the page of the app, which takes its place in a moment. */
export function page(
  heading: string,
  intro: string,
  sections: [heading: string, items: Row[]][] = [],
  /** Ready HTML for the end. */
  more = ""
): string {
  const parts = sections
    .filter(([, items]) => items.length > 0)
    .map(
      ([title, items]) =>
        `<h2 class="mt-6 mb-3 font-semibold text-foreground text-xl">${escapeHtml(title)}</h2>${rows(items)}`
    )
    .join("");
  return `<article class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8" id="list"><h1 class="font-semibold text-2xl text-foreground tracking-tight sm:text-3xl">${escapeHtml(heading)}</h1><p class="text-muted-foreground">${escapeHtml(intro)}</p>${parts}${more}</article>${ENGLISH_ONLY}`;
}

const note = (...parts: (string | null | undefined)[]) =>
  parts.filter(Boolean).join(" · ");

async function jobsBody(): Promise<string> {
  const { jobs } = await findJobs({});
  return page(
    "Jobs for travellers",
    "Seasonal and working holiday jobs for people who work while they travel. Reading and applying is free.",
    [
      [
        "Newest jobs",
        jobs
          .filter(isWorthASearchResult)
          .slice(0, SHOWN)
          .map((job) => ({
            href: `/marketplace/jobs/${job.id}`,
            label: job.title,
            note: note(job.company, placeText(job), payText(job)),
          })),
      ],
      [
        "Jobs by country",
        MAIN_COUNTRIES.map((slug) => ({
          href: `/jobs/in/${slug}`,
          label: `Jobs in ${COUNTRIES[slug].name}`,
        })),
      ],
      [
        "Jobs by type of work",
        Object.entries(CATEGORIES)
          .filter(([slug]) => slug !== "other")
          .map(([slug, { title }]) => ({
            href: `/jobs/category/${slug}`,
            label: title,
          })),
      ],
      [
        "Jobs with something extra",
        MAIN_PERKS.map((slug) => ({
          href: `/jobs/with/${slug}`,
          label: PERKS[slug].title,
        })),
      ],
    ]
  );
}

async function listingsBody(): Promise<string> {
  const { listings } = await findListings({
    kind: "sale",
    limit: SHOWN,
    offset: 0,
  });
  return page(
    "Marketplace for travellers",
    "Second-hand vans, cars, camping gear and clothes from other travellers. You write to the seller directly.",
    [
      [
        "Newest adverts",
        listings.map(({ id, title, price, currency, place }) => ({
          href: `/marketplace/listings/${id}`,
          label: title,
          note: note(
            price === null ? null : `${price} ${currency ?? ""}`,
            place
          ),
        })),
      ],
      [
        "Also useful",
        [
          {
            href: "/marketplace/rentals",
            label: "Borrow gear from travellers",
          },
          {
            href: "/guides/buying-a-car-in-australia",
            label: "Buying a car in Australia",
          },
          { href: "/tools/car-sale", label: "Papers for selling a car" },
          { href: "/safety", label: "How to trade safely" },
        ],
      ],
    ]
  );
}

export const listBody = (list: ListPage): Promise<string> =>
  list === "jobs" ? jobsBody() : listingsBody();
