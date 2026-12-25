import {
  type Block,
  findGuide,
  GUIDES,
  type Guide,
  guideSources,
  SOURCES,
  type SourceId,
} from "./_guides";
import { injectMeta } from "./_seo.js";
import {
  OPERATOR,
  prefersMarkdown,
  SITE,
  SITE_NAME,
  THEME_SCRIPT,
  THEME_STYLE,
} from "./_site.js";

/** "22 December 2026" */
const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export const config = {
  runtime: "edge",
};

/**
 * Server-rendered guides. Wired via vercel.json rewrites:
 *   /guides        -> /api/guides
 *   /guides/:slug  -> /api/guides?slug=:slug
 *
 * HTML by default; Markdown for `Accept: text/markdown` or a `.md` suffix.
 * The HTML is put into the app (src/pages/guides), which shows the same guide
 * in the language of the reader. Search engines read the English text here.
 */

const OG_IMAGE = `${SITE}/images/og-card.png`;
const INDEX_TITLE = "Working holiday and seasonal job guides";
const INDEX_DESCRIPTION =
  "Plain guides to working holiday visas, pay, tax and seasonal jobs, with links to the official sources and the date they were checked.";
const GUIDE_PATH = /^\/guides\/([^/]+)\/?$/;
const DISCLAIMER =
  "This is general information, not migration, tax or legal advice. Rules change; the official page decides.";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// [label](href) with an https or site-relative href, or **bold**.
const INLINE = /\[([^\]]+)\]\(((?:https:\/\/|\/)[^)\s]*)\)|\*\*([^*]+)\*\*/g;

/** Escapes text and turns the two supported inline marks into HTML. */
export function inlineHtml(text: string): string {
  let out = "";
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, label, href, bold] = match;
    out += escapeHtml(text.slice(last, match.index));
    out += bold
      ? `<strong>${escapeHtml(bold)}</strong>`
      : `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
    last = match.index + whole.length;
  }
  return out + escapeHtml(text.slice(last));
}

const plain = (text: string): string =>
  text.replace(INLINE, (_, label, _href, bold) => bold ?? label);

const absolute = (href: string): string =>
  href.startsWith("/") ? `${SITE}${href}` : href;

const markdownText = (text: string): string =>
  text.replace(/\]\((\/[^)\s]*)\)/g, `](${SITE}$1)`);

function refsHtml(src: SourceId[] | undefined, order: SourceId[]): string {
  if (!src?.length) {
    return "";
  }
  const links = src
    .map((id) => {
      const n = order.indexOf(id) + 1;
      return `<a href="#src-${n}" aria-label="Source ${n}">${n}</a>`;
    })
    .join(" ");
  return `<sup class="ref">${links}</sup>`;
}

function blockHtml(block: Block, order: SourceId[]): string {
  const refs = refsHtml(block.src, order);
  if (block.type === "p") {
    return `<p>${inlineHtml(block.text)}${refs}</p>`;
  }
  const note = refs ? `<p class="src">Source ${refs}</p>` : "";
  if (block.type === "table") {
    const head = block.head
      .map((h) => `<th scope="col">${inlineHtml(h)}</th>`)
      .join("");
    const rows = block.rows
      .map(
        (row) =>
          `<tr>${row
            .map((cell, i) =>
              i === 0
                ? `<th scope="row">${inlineHtml(cell)}</th>`
                : `<td data-label="${escapeHtml(plain(block.head[i] ?? ""))}">${inlineHtml(cell)}</td>`
            )
            .join("")}</tr>`
      )
      .join("");
    const wide = block.head.length > 2 ? ` class="wide"` : "";
    return `<div class="scroll"><table${wide}><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>${note}`;
  }
  const items = block.items.map((i) => `<li>${inlineHtml(i)}</li>`).join("");
  return `<${block.type}>${items}</${block.type}>${note}`;
}

const STYLE = `${THEME_STYLE}*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--text);font:17px/1.65 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;overflow-wrap:break-word}
a{color:var(--link);text-underline-offset:2px}
header{background:var(--surface);border-bottom:1px solid var(--line)}
header nav,main,footer div{max-width:46rem;margin:0 auto;padding-left:1.25rem;padding-right:1.25rem}
header nav{display:flex;flex-wrap:wrap;gap:.25rem 1.25rem;padding-top:.85rem;padding-bottom:.85rem}
header a{color:var(--link);text-decoration:none;font-weight:600}
header a.brand{margin-right:auto}
main{padding-top:1.75rem;padding-bottom:3rem}
h1,h2,h3{font-family:Lora,Georgia,"Times New Roman",serif;color:var(--link);line-height:1.25}
h1{font-size:clamp(1.75rem,6vw,2.4rem);margin:.5rem 0 1rem}
h2{font-size:1.45rem;margin:2.5rem 0 .75rem;padding-top:1.25rem;border-top:1px solid var(--line)}
h3{font-size:1.1rem;margin:1.5rem 0 .4rem}
p,ul,ol{margin:0 0 1rem;max-width:70ch}
ul,ol{padding-left:1.3rem}
li{margin-bottom:.4rem}
.crumbs,.meta,.src{font-size:.875rem;color:var(--muted)}
.src{margin-top:-.5rem}
.answer{background:var(--tint);border:1px solid var(--tint-line);border-radius:12px;padding:1rem 1.25rem .1rem;margin:1.25rem 0}
.toc{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:.9rem 1.25rem;font-size:.95rem}
.toc ul{list-style:none;padding:0;margin:.25rem 0 0;columns:14rem}
.toc li{margin:0;padding:.15rem 0;break-inside:avoid}
.scroll{overflow-x:auto;margin:0 0 1rem}
table{border-collapse:collapse;width:100%;background:var(--surface);font-size:.95rem;line-height:1.45}
th,td{border:1px solid var(--line);padding:.5rem .65rem;text-align:left;vertical-align:top}
thead th{background:var(--tint);color:var(--link)}
tbody th{font-weight:600}
sup.ref{font-size:.7rem;margin-left:.15rem;line-height:0}
sup.ref a{padding:0 .1rem}
.jobs,.cards{list-style:none;padding:0;display:grid;gap:.6rem}
.jobs{grid-template-columns:repeat(auto-fill,minmax(15rem,1fr))}
.jobs li,.cards li{margin:0}
.jobs a,.cards a{display:block;background:var(--surface);border:1px solid var(--line);border-radius:8px;text-decoration:none}
.jobs a{padding:.7rem .9rem;font-weight:600;height:100%}
.cards a{padding:1rem 1.15rem}
.cards strong{display:block;font-family:Lora,Georgia,serif;font-size:1.15rem;margin-bottom:.25rem}
.cards span{color:var(--muted);font-size:.95rem}
.sources{font-size:.9rem}
.note{font-size:.9rem;color:var(--muted);margin-top:2rem}
footer{background:var(--surface);border-top:1px solid var(--line);font-size:.875rem;color:var(--muted)}
footer div{padding-top:1.25rem;padding-bottom:1.5rem}
footer p a{margin-right:1rem}
@media (max-width:40rem){
table.wide,table.wide tbody,table.wide tr,table.wide th,table.wide td{display:block}
table.wide{background:none}
table.wide thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
table.wide tr{background:var(--surface);border:1px solid var(--line);border-radius:8px;margin-bottom:.6rem;overflow:hidden}
table.wide th,table.wide td{border:0;padding:.3rem .8rem}
table.wide tbody th{background:var(--tint);color:var(--link);padding-top:.45rem;padding-bottom:.45rem}
table.wide td::before{content:attr(data-label);display:block;font-size:.75rem;color:var(--muted)}
}`;

const jsonLdTag = (data: unknown): string =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

function breadcrumbs(trail: { name: string; url: string }[]): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

type Page = {
  title: string;
  description: string;
  canonical?: string;
  markdown?: string;
  ogType?: string;
  head?: string;
  body: string;
};

/** A page of its own, for when the app cannot be loaded. */
function htmlDocument(opts: Page): string {
  const { title, description, canonical, markdown, body } = opts;
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  const indexing = canonical
    ? `<link rel="canonical" href="${escapeHtml(canonical)}">
<meta name="robots" content="index, follow">
<meta property="og:url" content="${escapeHtml(canonical)}">`
    : `<meta name="robots" content="noindex, follow">`;
  const alternate = markdown
    ? `<link rel="alternate" type="text/markdown" href="${escapeHtml(markdown)}">`
    : "";
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t} | ${SITE_NAME}</title>
<meta name="description" content="${d}">
${indexing}
${alternate}
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:type" content="${opts.ogType ?? "website"}">
<meta property="og:image" content="${OG_IMAGE}">
<meta name="twitter:card" content="summary_large_image">
${opts.head ?? ""}
<style>${STYLE}</style><script>${THEME_SCRIPT}</script>
</head><body>
<header><nav aria-label="Main"><a class="brand" href="/">${SITE_NAME}</a><a href="/marketplace/jobs">Jobs</a><a href="/guides">Guides</a></nav></header>
<main>${body}</main>
<footer><div>
<p>${escapeHtml(OPERATOR.name)}, <a href="mailto:${OPERATOR.email}">${OPERATOR.email}</a></p>
<p><a href="/legal/privacy-policy">Privacy</a><a href="/legal/terms-of-service">Terms</a><a href="/info/contact">Contact</a></p>
</div></footer>
</body></html>`;
}

/** The page inside the app, which then shows it with its menu and language. */
function inShell(shell: string, page: Page): string {
  const extra = [
    page.markdown
      ? `<link rel="alternate" type="text/markdown" href="${escapeHtml(page.markdown)}">`
      : "",
    page.head ?? "",
  ].join("\n");
  return injectMeta(shell, {
    title: page.title,
    description: page.description,
    image: OG_IMAGE,
    canonical: page.canonical ?? `${SITE}/guides`,
    ogType: page.ogType ?? "website",
    noindex: !page.canonical,
    // React clears #root, and this style with it, when the app starts.
    bodyHtml: `<style>${STYLE}</style><main>${page.body}</main>`,
  }).replace("</head>", () => `${extra}\n</head>`);
}

async function html(req: Request, page: Page): Promise<string> {
  try {
    const res = await fetch(new URL("/app.html", req.url), {
      headers: { "x-prerender-shell": "1" },
      signal: AbortSignal.timeout(5000),
    });
    const shell = res.ok ? await res.text() : "";
    if (shell.includes('<div id="root"></div>')) {
      return inShell(shell, page);
    }
  } catch {
    // The text is what people came for.
  }
  return htmlDocument(page);
}

export const renderGuideHtml = (guide: Guide): string =>
  htmlDocument(guidePage(guide));

function guidePage(guide: Guide): Page {
  const url = `${SITE}/guides/${guide.slug}`;
  const order = guideSources(guide);
  const toc = [
    ...guide.sections.map((s) => [s.id, s.heading]),
    ["faq", "Common questions"],
    ["job-lists", "Find jobs"],
    ["sources", "Sources"],
  ]
    .map(([id, label]) => `<li><a href="#${id}">${escapeHtml(label)}</a></li>`)
    .join("");
  const sections = guide.sections
    .map(
      (s) =>
        `<section id="${s.id}"><h2>${escapeHtml(s.heading)}</h2>${s.blocks
          .map((b) => blockHtml(b, order))
          .join("")}</section>`
    )
    .join("");
  const faqs = guide.faq
    .map(
      (f) =>
        `<h3>${escapeHtml(f.q)}</h3><p>${inlineHtml(f.a)}${refsHtml(f.src, order)}</p>`
    )
    .join("");
  const jobs = guide.jobs
    .map(
      (j) =>
        `<li><a href="${escapeHtml(j.href)}">${escapeHtml(j.label)}</a></li>`
    )
    .join("");
  const sources = order
    .map(
      (id, i) =>
        `<li id="src-${i + 1}"><a href="${escapeHtml(SOURCES[id].url)}">${escapeHtml(SOURCES[id].title)}</a></li>`
    )
    .join("");
  const sourcesHtml = order.length
    ? `<p>Figures were collected from these official sources on ${dayLabel(guide.updated)}. Rules and fees change, so confirm them on the linked page before you apply or pay.</p><ol>${sources}</ol>`
    : "<p>This guide is practical advice and quotes no official figures.</p>";

  const organization = {
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE,
  };
  const head = [
    jsonLdTag({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: guide.title,
      description: guide.description,
      image: OG_IMAGE,
      datePublished: guide.published,
      dateModified: guide.updated,
      inLanguage: "en",
      mainEntityOfPage: url,
      author: organization,
      publisher: organization,
    }),
    jsonLdTag(
      breadcrumbs([
        { name: "Home", url: `${SITE}/` },
        { name: "Guides", url: `${SITE}/guides` },
        { name: guide.title, url },
      ])
    ),
    jsonLdTag({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: guide.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: plain(f.a) },
      })),
    }),
  ].join("\n");

  const body = `<article>
<p class="crumbs"><a href="/guides">Guides</a> / ${escapeHtml(guide.title)}</p>
<h1>${escapeHtml(guide.title)}</h1>
<p class="meta">Updated ${dayLabel(guide.updated)} · <a href="#sources">Sources</a></p>
<div class="answer">${guide.answer.map((b) => blockHtml(b, order)).join("")}</div>
<nav class="toc" aria-label="Contents"><strong>On this page</strong><ul>${toc}</ul></nav>
${sections}
<section id="faq"><h2>Common questions</h2>${faqs}</section>
<section id="job-lists"><h2>Find jobs</h2><ul class="jobs">${jobs}</ul></section>
<section id="sources" class="sources"><h2>Sources</h2>${sourcesHtml}</section>
<p class="note">${DISCLAIMER}</p>
</article>`;

  return {
    title: guide.title,
    description: guide.description,
    canonical: url,
    markdown: `${url}.md`,
    ogType: "article",
    head,
    body,
  };
}

function indexPage(): Page {
  const url = `${SITE}/guides`;
  const cards = GUIDES.map(
    (g) =>
      `<li><a href="/guides/${g.slug}"><strong>${escapeHtml(g.title)}</strong><span>${escapeHtml(g.description)}</span></a></li>`
  ).join("");
  return {
    title: INDEX_TITLE,
    description: INDEX_DESCRIPTION,
    canonical: url,
    head: jsonLdTag(
      breadcrumbs([
        { name: "Home", url: `${SITE}/` },
        { name: "Guides", url },
      ])
    ),
    body: `<h1>${INDEX_TITLE}</h1>
<p>${INDEX_DESCRIPTION}</p>
<ul class="cards">${cards}</ul>
<p class="note">${DISCLAIMER}</p>`,
  };
}

function blockMarkdown(block: Block, order: SourceId[]): string {
  const refs = (block.src ?? [])
    .map((id) => `[${order.indexOf(id) + 1}]`)
    .join("");
  if (block.type === "p") {
    return `${markdownText(block.text)}${refs ? ` ${refs}` : ""}`;
  }
  let out: string;
  if (block.type === "table") {
    const row = (cells: string[]) =>
      `| ${cells.map((c) => markdownText(c).replace(/[\\|]/g, "\\$&")).join(" | ")} |`;
    out = [
      row(block.head),
      row(block.head.map(() => "---")),
      ...block.rows.map(row),
    ].join("\n");
  } else {
    out = block.items
      .map(
        (item, i) =>
          `${block.type === "ol" ? `${i + 1}.` : "-"} ${markdownText(item)}`
      )
      .join("\n");
  }
  return refs ? `${out}\n\nSource ${refs}` : out;
}

export function renderGuideMarkdown(guide: Guide): string {
  const order = guideSources(guide);
  const parts = [
    `# ${guide.title}`,
    `Updated ${dayLabel(guide.updated)}. Canonical: ${SITE}/guides/${guide.slug}`,
    ...guide.answer.map((b) => blockMarkdown(b, order)),
    ...guide.sections.flatMap((s) => [
      `## ${s.heading}`,
      ...s.blocks.map((b) => blockMarkdown(b, order)),
    ]),
    "## Common questions",
    ...guide.faq.flatMap((f) => [
      `### ${f.q}`,
      blockMarkdown({ type: "p", text: f.a, src: f.src }, order),
    ]),
    "## Find jobs",
    guide.jobs.map((j) => `- [${j.label}](${absolute(j.href)})`).join("\n"),
    "## Sources",
    order.length
      ? order
          .map(
            (id, i) => `${i + 1}. [${SOURCES[id].title}](${SOURCES[id].url})`
          )
          .join("\n")
      : "This guide is practical advice and quotes no official figures.",
    DISCLAIMER,
  ];
  return `${parts.join("\n\n")}\n`;
}

function renderIndexMarkdown(): string {
  const list = GUIDES.map(
    (g) => `- [${g.title}](${SITE}/guides/${g.slug}.md): ${g.description}`
  ).join("\n");
  return `# ${INDEX_TITLE}\n\n${INDEX_DESCRIPTION}\n\n${list}\n\n${DISCLAIMER}\n`;
}

function respond(
  body: string,
  markdown: boolean,
  status: number,
  canonical?: string
): Response {
  const headers: Record<string, string> = {
    "Content-Type": `${markdown ? "text/markdown" : "text/html"}; charset=utf-8`,
    "Cache-Control":
      status === 200
        ? "public, s-maxage=3600, stale-while-revalidate=86400"
        : "public, s-maxage=60",
    Vary: "Accept",
  };
  if (markdown && canonical) {
    headers.Link = `<${canonical}>; rel="canonical"`;
  }
  return new Response(body, { status, headers });
}

async function notFound(req: Request, markdown: boolean): Promise<Response> {
  const title = "Guide not found";
  if (markdown) {
    return respond(`# ${title}\n\nSee all guides: ${SITE}/guides\n`, true, 404);
  }
  return respond(
    await html(req, {
      title,
      description: "This guide does not exist.",
      body: `<h1>${title}</h1><p>There is no guide at this address. <a href="/guides">See all guides</a> or <a href="/marketplace/jobs">browse jobs</a>.</p>`,
    }),
    false,
    404
  );
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const requested =
    url.searchParams.get("slug") ?? url.pathname.match(GUIDE_PATH)?.[1] ?? "";
  const suffixed = requested.endsWith(".md");
  const slug = suffixed ? requested.slice(0, -3) : requested;
  const markdown = suffixed || prefersMarkdown(req);

  if (!slug) {
    return respond(
      markdown ? renderIndexMarkdown() : await html(req, indexPage()),
      markdown,
      200,
      `${SITE}/guides`
    );
  }
  const guide = findGuide(slug);
  if (!guide) {
    return notFound(req, markdown);
  }
  return respond(
    markdown ? renderGuideMarkdown(guide) : await html(req, guidePage(guide)),
    markdown,
    200,
    `${SITE}/guides/${guide.slug}`
  );
}
