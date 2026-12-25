/**
 * Who runs the site and what it offers, for readers that do not run
 * JavaScript. One source for the home page's HTML and its Markdown version,
 * the structured data, the guides and the MCP server card.
 */
export const SITE = "https://www.backpackerportal.com";
export const SITE_NAME = "Backpacker Portal";

// Same facts as src/settings/contact-config.ts; tests/unit/agents.test.ts
// compares them (edge functions cannot import from src).
export const OPERATOR = {
  name: "BackpackerPortal",
  legalName: "Jan Hanč",
  registrationNumber: "06328229",
  street: "Ústecká 94/9",
  postalCode: "403 32",
  city: "Povrly",
  country: "Czech Republic",
  countryCode: "CZ",
  email: "contact@backpackerportal.com",
  phone: "+420 734 839 007",
};
export const OPERATOR_ADDRESS = `${OPERATOR.street}, ${OPERATOR.postalCode} ${OPERATOR.city}, ${OPERATOR.country}`;

const DESCRIPTION =
  "Jobs, gear and shared rides for people who work and live abroad for a while: working-holiday, seasonal, hospitality, farm, ski and tourism jobs, mostly in New Zealand, Australia, Canada, the United Kingdom and the United States, second-hand gear and vehicles, gear to borrow, trip plans and answers from travellers.";

/**
 * Only profiles that were checked. The official business register confirms
 * name, number and address. Add social profiles once they really exist.
 */
const SAME_AS = [
  `https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty/${OPERATOR.registrationNumber}`,
];

const ORGANIZATION = { "@id": `${SITE}/#organization` };
const WEBSITE = { "@id": `${SITE}/#website` };

const organization = {
  "@type": "Organization",
  ...ORGANIZATION,
  name: SITE_NAME,
  legalName: OPERATOR.legalName,
  url: `${SITE}/`,
  logo: { "@type": "ImageObject", url: `${SITE}/icons/icon-512.png` },
  image: `${SITE}/images/og-card.png`,
  description: DESCRIPTION,
  email: OPERATOR.email,
  telephone: OPERATOR.phone,
  address: {
    "@type": "PostalAddress",
    streetAddress: OPERATOR.street,
    postalCode: OPERATOR.postalCode,
    addressLocality: OPERATOR.city,
    addressCountry: OPERATOR.countryCode,
  },
  identifier: {
    "@type": "PropertyValue",
    name: "Czech company registration number (IČO)",
    value: OPERATOR.registrationNumber,
  },
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    email: OPERATOR.email,
    telephone: OPERATOR.phone,
    url: `${SITE}/info/contact`,
  },
  sameAs: SAME_AS,
};

const website = {
  "@type": "WebSite",
  ...WEBSITE,
  name: SITE_NAME,
  url: `${SITE}/`,
  description: DESCRIPTION,
  publisher: ORGANIZATION,
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${SITE}/marketplace/jobs?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

const homePage = {
  "@type": "WebPage",
  "@id": `${SITE}/#webpage`,
  url: `${SITE}/`,
  name: "Backpacker Portal: work, travel and life abroad",
  description: DESCRIPTION,
  isPartOf: WEBSITE,
  about: ORGANIZATION,
};

const searchApi = {
  "@type": "WebAPI",
  "@id": `${SITE}/#api`,
  name: "Backpacker Portal search for AI assistants",
  description:
    "Read-only search of jobs and adverts without login: an MCP server, and jobs as JSON, Markdown and RSS.",
  url: `${SITE}/mcp`,
  documentation: `${SITE}/ai`,
  provider: ORGANIZATION,
};

/** Organization and WebSite on every page; the rest describes the home page. */
export function siteJsonLd(isHome: boolean): string {
  const graph = isHome
    ? [organization, website, homePage, searchApi]
    : [organization, website];
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replace(/</g, "\\u003c");
}

const HEADING = "Work, travel and life abroad";
const INTRO = `${DESCRIPTION} Jobs are refreshed daily. Browsing is free and needs no account; for most jobs people apply on the original posting.`;

const SECTIONS: { title: string; links: [label: string, path: string][] }[] = [
  {
    title: "Find work",
    links: [
      ["All jobs, with filters and a map", "/marketplace/jobs"],
      ["Jobs in New Zealand", "/jobs/in/new-zealand"],
      ["Jobs in Australia", "/jobs/in/australia"],
      ["Jobs in Canada", "/jobs/in/canada"],
      ["Jobs in the United Kingdom", "/jobs/in/united-kingdom"],
      ["Jobs in the United States", "/jobs/in/united-states"],
      ["Jobs with accommodation", "/jobs/with/accommodation"],
      ["Jobs with no experience needed", "/jobs/with/no-experience"],
      ["Working holiday jobs", "/jobs/with/working-holiday"],
      ["Ski and winter jobs", "/jobs/with/ski"],
      ["Farm jobs", "/jobs/category/agriculture"],
    ],
  },
  {
    title: "For the road",
    links: [
      ["Working holiday guides", "/guides"],
      ["Second-hand gear and vehicles", "/marketplace/listings"],
      ["Gear to borrow", "/marketplace/rentals"],
      ["Trip plans of members", "/travel"],
      ["Travel stories", "/travel-logs"],
      ["Trip budget", "/tools/budget"],
      ["Checklist before you go", "/tools/checklist"],
      ["Questions and answers from travellers", "/questions"],
      ["Emergency numbers and safety", "/safety"],
      ["Buying or selling a car", "/tools/car-sale"],
    ],
  },
  {
    title: "For AI assistants",
    links: [
      ["How to connect an AI assistant", "/ai"],
      ["Search API and MCP server for machines", "/llms.txt"],
      ["MCP server card", "/.well-known/mcp/server-card.json"],
      ["Sitemap", "/sitemap.xml"],
    ],
  },
  {
    title: "About us",
    links: [
      ["About", "/info/about"],
      ["Contact", "/info/contact"],
      ["Help", "/info/help"],
      ["Questions and answers", "/faq"],
      ["Terms of service", "/legal/terms-of-service"],
      ["Privacy policy", "/legal/privacy-policy"],
      ["Cookies", "/legal/cookies"],
    ],
  },
];

const dial = OPERATOR.phone.replaceAll(" ", "");
const IMPRINT = `${SITE_NAME} is run by ${OPERATOR.legalName}, registration number ${OPERATOR.registrationNumber}, ${OPERATOR_ADDRESS}.`;

/**
 * What the home page says before (or without) JavaScript; React replaces it.
 * All texts are the constants above, so nothing here needs escaping.
 */
export function homeHtml(heading: "h1" | "p" = "h1"): string {
  const sections = SECTIONS.map(
    ({ title, links }) =>
      `<h2 class="mt-6 font-semibold text-lg">${title}</h2><ul>${links
        .map(
          ([label, path]) =>
            `<li><a class="text-primary underline" href="${path}">${label}</a></li>`
        )
        .join("")}</ul>`
  ).join("\n");
  return `<div class="mx-auto max-w-5xl px-4 py-8 text-foreground">
<${heading} class="font-bold text-3xl">${HEADING}</${heading}>
<p class="mt-3">${INTRO}</p>
${sections}
<p class="mt-6">${IMPRINT} <a class="underline" href="mailto:${OPERATOR.email}">${OPERATOR.email}</a>, <a class="underline" href="tel:${dial}">${OPERATOR.phone}</a></p>
</div>`;
}

export function homeMarkdown(): string {
  const sections = SECTIONS.map(
    ({ title, links }) =>
      `## ${title}\n\n${links
        .map(([label, path]) => `- [${label}](${SITE}${path})`)
        .join("\n")}`
  );
  return [
    `# ${SITE_NAME}: ${HEADING.toLowerCase()}`,
    INTRO,
    ...sections,
    "## Contact",
    `${IMPRINT} E-mail: [${OPERATOR.email}](mailto:${OPERATOR.email}). Phone: ${OPERATOR.phone}.`,
    "",
  ].join("\n\n");
}

function quality(accept: string, type: string): number {
  for (const part of accept.split(",")) {
    const [name, ...params] = part.split(";").map((v) => v.trim());
    if (name.toLowerCase() === type) {
      const q = params.find((v) => v.startsWith("q="));
      return q ? Number(q.slice(2)) || 0 : 1;
    }
  }
  return 0;
}

/** Whether the reader asks for Markdown at least as much as for HTML. */
export function prefersMarkdown(req: Request): boolean {
  const accept = req.headers.get("accept") ?? "";
  const markdown = quality(accept, "text/markdown");
  return markdown > 0 && markdown >= quality(accept, "text/html");
}

/**
 * Light or dark, decided before the first paint: what the reader chose
 * (localStorage "theme"), else what their device prefers. Paper is always
 * light. src/hooks/use-theme.ts announces a new choice with "themechange".
 */
export const THEME_SCRIPT = `(function(){
var root=document.documentElement,device=matchMedia("(prefers-color-scheme: dark)");
function apply(){var theme=null;try{theme=localStorage.getItem("theme")}catch(e){}
var dark=theme==="dark"||(theme!=="light"&&device.matches);
root.classList.toggle("dark",dark);
document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.content=dark?"#0d1715":"#0f766e"})}
apply();device.addEventListener("change",apply);
["storage","themechange","afterprint"].forEach(function(name){addEventListener(name,apply)});
addEventListener("beforeprint",function(){root.classList.remove("dark")})})()`;

/** Colours of the server-rendered pages, the same as in src/theme.css. */
export const THEME_STYLE = `:root{color-scheme:light;--page:#f6f8f5;--surface:#ffffff;--text:#17231f;--muted:#52645c;--link:#115e59;--line:#d8e2dc;--tint:#e0f2ee;--tint-line:#a3d5cc}
:root.dark{color-scheme:dark;--page:#0d1715;--surface:#14231f;--text:#e8f1ed;--muted:#a8bbb3;--link:#74d8ca;--line:#294039;--tint:#173b36;--tint-line:#2a6d64}
`;
