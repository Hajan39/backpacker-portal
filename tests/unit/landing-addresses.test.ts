import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { CATEGORIES, COUNTRIES, PERKS } from "../../api/_jobs.ts";
import { resolveLanding } from "../../api/jobs-landing.ts";

const { rewrites } = JSON.parse(readFileSync("routes.json", "utf8")) as {
  rewrites: { source: string; destination: string }[];
};

/** What the server does with an address: the first rule that fits fills in. */
function open(path: string) {
  for (const { source, destination } of rewrites) {
    const names = [...source.matchAll(/:(\w+)/g)].map(([, name]) => name);
    const fits = path.match(
      new RegExp(`^${source.replace(/:\w+(\([^)]*\))?/g, "([^/]+)")}$`)
    );
    if (fits) {
      const target = names.reduce(
        (url, name, i) => url.replace(`:${name}`, fits[i + 1]),
        destination
      );
      const { pathname, searchParams } = new URL(target, "https://site.test");
      expect(pathname).toBe("/api/jobs-landing");
      return resolveLanding(
        searchParams.get("type"),
        searchParams.get("value"),
        searchParams.get("country")
      );
    }
  }
  return null;
}

const topics = [
  ...Object.keys(CATEGORIES).map((name) => `/jobs/category/${name}`),
  ...Object.keys(PERKS).map((name) => `/jobs/with/${name}`),
];
const inCountries = Object.keys(COUNTRIES).flatMap((country) => [
  `/jobs/in/${country}`,
  ...topics.map((topic) => `${topic}/in/${country}`),
]);
const pages = [...topics, ...inCountries];

it("every page of jobs in the sitemap opens under its own address", () => {
  expect(pages.filter((path) => open(path)?.path !== path)).toEqual([]);
});

it("every page of jobs says enough in search results and nothing twice", () => {
  const texts = pages.map((path) => {
    const page = open(path);
    return page?.description ?? page?.intro ?? "";
  });
  expect(new Set(texts).size).toBe(pages.length);
  expect(texts.filter((text) => text.length < 90)).toEqual([]);
  expect(open("/jobs/with/meals/in/canada")?.description).toBe(
    "Jobs that mention meals. Current jobs in Canada for people who work while they travel, free to browse without an account."
  );
});
