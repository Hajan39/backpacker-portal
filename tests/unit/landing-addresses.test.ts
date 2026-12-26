import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { CATEGORIES, COUNTRIES, PERKS } from "../../api/_jobs.ts";
import { resolveLanding } from "../../api/jobs-landing.ts";

const { rewrites } = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  rewrites: { source: string; destination: string }[];
};

/** What Vercel does with an address: the first rule that fits fills in. */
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

it("every page of jobs in the sitemap opens under its own address", () => {
  const topics = [
    ...Object.keys(CATEGORIES).map((name) => `/jobs/category/${name}`),
    ...Object.keys(PERKS).map((name) => `/jobs/with/${name}`),
  ];
  const paths = Object.keys(COUNTRIES).flatMap((country) => [
    `/jobs/in/${country}`,
    ...topics.map((topic) => `${topic}/in/${country}`),
  ]);
  const wrong = [...topics, ...paths].filter(
    (path) => open(path)?.path !== path
  );
  expect(wrong).toEqual([]);
});
