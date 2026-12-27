import { execFileSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { authMails } from "../../scripts/build/auth-mails.mjs";
import { THEME_SCRIPT, THEME_STYLE } from "../../api/_site.ts";

const css = readFileSync("src/theme.css", "utf8");

const block = (selector: string) => {
  const start = css.indexOf(`${selector} {`);
  return Object.fromEntries(
    [
      ...css
        .slice(start, css.indexOf("}", start))
        .matchAll(/--([\w-]+): (#[0-9a-f]{6});/g),
    ].map(([, name, value]) => [name, value])
  );
};
const light = block(":root");
const dark = { ...light, ...block(".dark") };

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

const SURFACES = ["background", "card", "muted", "muted-strong"];
const KINDS = ["primary", "accent", "success", "warning", "danger", "info"];

/** Text on what it is used on: 4.5:1. */
const TEXT = [
  ...SURFACES.map((s) => ["foreground", s]),
  ...SURFACES.map((s) => ["muted-foreground", s]),
  ...KINDS.flatMap((kind) => [
    ...SURFACES.map((s) => [`${kind}-text`, s]),
    [`${kind}-text`, `${kind}-soft`],
    ["foreground", `${kind}-soft`],
    ["muted-foreground", `${kind}-soft`],
    [`${kind}-foreground`, kind],
    [`${kind}-foreground`, `${kind}-hover`],
  ]),
  ["gold-foreground", "gold"],
  ["foreground", "gold-soft"],
  ["muted-foreground", "gold-soft"],
  ...["night", "night-soft"].flatMap((s) => [
    ["night-muted", s],
    ["night-primary", s],
    ["night-accent", s],
  ]),
];
/** Edges of fields and the focus ring: 3:1. */
const EDGES = ["input", "ring"].flatMap((line) =>
  ["background", "card", "muted"].map((s) => [line, s])
);

describe.each([
  ["light", light],
  ["dark", dark],
])("%s colours", (_, colours) => {
  it("keeps text and edges readable", () => {
    const bad = [
      ...TEXT.map((pair) => ({ pair, least: 4.5 })),
      ...EDGES.map((pair) => ({ pair, least: 3 })),
    ]
      .map(({ pair: [front, back], least }) => ({
        pair: `${front} on ${back}`,
        ratio: contrast(colours[front], colours[back]),
        least,
      }))
      .filter(({ ratio, least }) => !(ratio >= least));
    expect(bad).toEqual([]);
  });
});

it("server-rendered pages have the same colours", () => {
  const names = {
    page: "background",
    surface: "card",
    text: "foreground",
    muted: "muted-foreground",
    link: "primary-text",
    line: "border",
    tint: "primary-soft",
    "tint-line": "primary-line",
  };
  const [lightStyle, darkStyle] = THEME_STYLE.split(":root.dark");
  for (const [theirs, ours] of Object.entries(names)) {
    expect(lightStyle).toContain(`--${theirs}:${light[ours]}`);
    expect(darkStyle).toContain(`--${theirs}:${dark[ours]}`);
  }
  expect(THEME_SCRIPT).toContain(dark.background);
  expect(THEME_SCRIPT).toContain(light.primary);
  const manifest = JSON.parse(readFileSync("public/manifest.json", "utf8"));
  expect(manifest.theme_color).toBe(light.primary);
  expect(manifest.background_color).toBe(light.background);
});

it("e-mails use the light colours", () => {
  const allowed = new Set(Object.values(light));
  const used = ["api/_mail-design.ts", "api/send-job-alerts.ts"].flatMap(
    (file) => readFileSync(file, "utf8").match(/#[0-9a-f]{6}\b/g) ?? []
  );
  expect(used.length).toBeGreaterThan(5);
  expect(used.filter((colour) => !allowed.has(colour))).toEqual([]);
});

it("the sign-in e-mails for Supabase match the design", () => {
  for (const [name, content] of Object.entries(authMails())) {
    expect(readFileSync(`supabase/templates/${name}`, "utf8")).toBe(content);
  }
});

it("components name a colour by its meaning, not by its shade", () => {
  // git grep ends with 1 when it finds nothing.
  let found = "";
  try {
    found = execFileSync(
      "git",
      [
        "grep",
        "-nE",
        "(bg|text|border|ring|from|via|to|fill|stroke|divide|outline)-(gray|slate|zinc|neutral|stone|primary|secondary|accent|info|danger|success|warning|error|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]+",
        "--",
        "src/*.tsx",
        "src/*.ts",
        "api/*.ts",
        "scripts/build/*.ts",
      ],
      { encoding: "utf8" }
    );
  } catch {
    // Nothing found.
  }
  expect(found).toBe("");
});

it("no text has the colour of its own background", () => {
  const bad = globSync("src/**/*.tsx").flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(/["`]([^"`\n]*)["`]/g)]
      .map(([, classes]) => classes.split(" "))
      .filter((classes) =>
        ["primary", "accent", "success", "warning", "danger", "info"].some(
          (name) =>
            classes.includes(`bg-${name}`) && classes.includes(`text-${name}`)
        )
      )
      .map((classes) => `${file}: ${classes.join(" ")}`)
  );
  expect(bad).toEqual([]);
});
