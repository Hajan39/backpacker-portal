import { BROKEN, type PageFacts, type Section } from "./page-facts.ts";

/** How sure we are of the harm, from worst to least. */
type Effect = "blocks" | "loses" | "gains" | "unsure";
export type Finding = {
  rule: string;
  section: Section | "site";
  area: "technical" | "content";
  effect: Effect;
  priority: 0 | 1 | 2 | 3;
  pages: number;
  total: number;
  examples: string[];
};
type Rule = Pick<Finding, "rule" | "area" | "effect"> & {
  sections: Section[];
  /** Which of the pages have the problem. */
  broken: (page: PageFacts, all: PageFacts[]) => boolean;
};

const OURS: Section[] = ["static", "landing"];
const ALL: Section[] = [...OURS, "jobs"];
const EXAMPLES = 5;
/** From this share on, it is the template that is wrong and not one page. */
const MANY = 0.2;
const SHORT_DESCRIPTION = 50;
/** Chinese, Japanese and Korean say the same in far fewer characters. */
const WIDE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const LONG_TITLE = 75;
const FEW_WORDS = 100;
/** Adverts end while we read, so a few that are gone mean nothing. */
const JOBS_THAT_END = 0.02;
const COMMENT = /#.*/;
const LINE = /^\s*([\w-]+)\s*:\s*(.*?)\s*$/;

const sameAs = (key: "title" | "description") => {
  const counts = new WeakMap<PageFacts[], Map<string, number>>();
  return (page: PageFacts, all: PageFacts[]) => {
    let known = counts.get(all);
    if (!known) {
      known = new Map();
      for (const one of all) {
        known.set(one[key], (known.get(one[key]) ?? 0) + 1);
      }
      counts.set(all, known);
    }
    return page[key] !== "" && (known.get(page[key]) ?? 0) > 1;
  };
};

const rules = (site: string): Rule[] => [
  {
    rule: "not_open",
    area: "technical",
    effect: "blocks",
    sections: ALL,
    broken: ({ status }) => status !== 200,
  },
  {
    rule: "noindex",
    area: "technical",
    effect: "blocks",
    sections: ALL,
    broken: ({ status, indexable }) => status === 200 && !indexable,
  },
  {
    rule: "canonical_elsewhere",
    area: "technical",
    effect: "blocks",
    sections: ALL,
    broken: ({ status, canonical, path }) =>
      status === 200 &&
      canonical !== "" &&
      canonical !== (path === "/" ? `${site}/` : site + path) &&
      !(path === "/" && canonical === site),
  },
  {
    rule: "canonical_missing",
    area: "technical",
    effect: "unsure",
    sections: ALL,
    broken: ({ status, canonical }) => status === 200 && canonical === "",
  },
  {
    rule: "structured_data_broken",
    area: "technical",
    effect: "gains",
    sections: ALL,
    broken: ({ structured_data }) => structured_data.includes(BROKEN),
  },
  {
    rule: "title_missing",
    area: "content",
    effect: "loses",
    sections: ALL,
    broken: ({ status, title }) => status === 200 && title === "",
  },
  {
    rule: "title_same",
    area: "content",
    effect: "gains",
    sections: OURS,
    broken: sameAs("title"),
  },
  {
    rule: "title_long",
    area: "content",
    effect: "unsure",
    sections: OURS,
    broken: ({ title }) => title.length > LONG_TITLE,
  },
  {
    rule: "description_same",
    area: "content",
    effect: "gains",
    sections: OURS,
    broken: sameAs("description"),
  },
  {
    rule: "description_short",
    area: "content",
    effect: "unsure",
    sections: OURS,
    broken: ({ status, description }) =>
      status === 200 &&
      description.length < SHORT_DESCRIPTION / (WIDE.test(description) ? 2 : 1),
  },
  {
    rule: "few_words",
    area: "content",
    effect: "unsure",
    // The browser draws the rest of the static pages, so their HTML is short.
    sections: ["landing", "jobs"],
    broken: ({ status, words }) => status === 200 && words < FEW_WORDS,
  },
  {
    rule: "job_without_markup",
    area: "technical",
    effect: "unsure",
    sections: ["jobs"],
    broken: ({ status, structured_data }) =>
      status === 200 && !structured_data.includes("JobPosting"),
  },
];

/**
 * P0 only for what keeps a large part of our own pages out of Google. Until we
 * know about visits, nothing we only suppose is more than P3.
 */
export function priorityOf(
  effect: Effect,
  section: Finding["section"],
  share: number
): Finding["priority"] {
  if (effect === "unsure") {
    return 3;
  }
  if (effect === "gains") {
    return 2;
  }
  const serious = share >= MANY && section !== "jobs";
  if (effect === "blocks") {
    if (serious) {
      return 0;
    }
    return section === "jobs" && share < MANY ? 2 : 1;
  }
  return serious ? 1 : 2;
}

export function findingsIn(pages: PageFacts[], site: string): Finding[] {
  return rules(site).flatMap(({ sections, broken, ...rule }) =>
    sections.flatMap((section) => {
      const all = pages.filter((page) => page.section === section);
      const wrong = all.filter((page) => broken(page, all));
      const few =
        section === "jobs" && wrong.length < all.length * JOBS_THAT_END;
      return wrong.length === 0 || few
        ? []
        : [
            {
              ...rule,
              section,
              priority: priorityOf(
                rule.effect,
                section,
                wrong.length / all.length
              ),
              pages: wrong.length,
              total: all.length,
              examples: wrong.slice(0, EXAMPLES).map(({ path }) => path),
            },
          ];
    })
  );
}

/** Pages of the sitemap that robots.txt closes to every crawler. */
export function closedByRobots(robots: string, pages: PageFacts[]): Finding[] {
  const closed: string[] = [];
  const open: string[] = [];
  let everybody = false;
  let naming = false;
  for (const line of robots.split("\n")) {
    const [, name, value] = line.replace(COMMENT, "").match(LINE) ?? [];
    const key = name?.toLowerCase();
    if (key === "user-agent") {
      everybody = value === "*" || (naming && everybody);
      naming = true;
    } else if (key) {
      naming = false;
      if (everybody && value && (key === "disallow" || key === "allow")) {
        (key === "allow" ? open : closed).push(value);
      }
    }
  }
  const fits = (path: string, rule: string) =>
    new RegExp(
      `^${rule
        .replace(/[.+?^{}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*")
        .replace(/\$(?!$)/g, "\\$")}`
    ).test(path);
  const longest = (path: string, list: string[]) =>
    Math.max(
      -1,
      ...list.filter((rule) => fits(path, rule)).map((r) => r.length)
    );
  const wrong = pages.filter(
    ({ path }) => longest(path, closed) > longest(path, open)
  );
  return wrong.length === 0
    ? []
    : [
        {
          rule: "robots_closed",
          section: "site",
          area: "technical",
          effect: "blocks",
          priority: 0,
          pages: wrong.length,
          total: pages.length,
          examples: wrong.slice(0, EXAMPLES).map(({ path }) => path),
        },
      ];
}
