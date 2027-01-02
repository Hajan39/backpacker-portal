import {
  type Block,
  findGuide,
  GUIDES,
  type Guide,
  type GuideTexts,
  guideAlternates,
  guideDay,
  guidePath,
  guideSources,
  guideText,
  isGuideLanguage,
  LABELS,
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

export const config = {
  runtime: "edge",
};

/**
 * Server-rendered guides. Wired via vercel.json rewrites:
 *   /guides        -> /api/guides
 *   /guides/:slug  -> /api/guides?slug=:slug
 *   /cs/guides/... -> the same with lang=cs, for every GUIDE_LANGUAGES
 *
 * HTML by default; Markdown for `Accept: text/markdown` or a `.md` suffix.
 * The HTML is put into the app (src/pages/guides), which then shows the same
 * guide with its menu. Search engines read the text here.
 */

const OG_IMAGE = `${SITE}/images/og-card.png`;
const HTML_LANG = /<html lang="[^"]*"/;
const GUIDE_PATH = /^(?:\/([a-z]{2}))?\/guides(?:\/([^/]+))?\/?$/;
/** The language of a page and its texts. */
type Locale = {
  language: string;
  t: (english: string, values?: Record<string, string>) => string;
};

const locale = (language: string, texts?: GuideTexts): Locale => ({
  language,
  t: (english, values) => guideText(texts, language, english, values),
});
const ENGLISH = locale("en");

/** The guide with every text in the language of the page. */
function translate(guide: Guide, { t }: Locale): Guide {
  const all = (texts: string[]) => texts.map((text) => t(text));
  const block = (b: Block): Block => {
    if (b.type === "p") {
      return { ...b, text: t(b.text) };
    }
    return b.type === "table"
      ? { ...b, head: all(b.head), rows: b.rows.map(all) }
      : { ...b, items: all(b.items) };
  };
  return {
    ...guide,
    title: t(guide.title),
    description: t(guide.description),
    answer: guide.answer.map(block),
    sections: guide.sections.map((s) => ({
      ...s,
      heading: t(s.heading),
      blocks: s.blocks.map(block),
    })),
    faq: guide.faq.map((f) => ({ ...f, q: t(f.q), a: t(f.a) })),
    jobs: guide.jobs.map((j) => ({ ...j, label: t(j.label) })),
  };
}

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

function refsHtml(
  src: SourceId[] | undefined,
  order: SourceId[],
  source: string
): string {
  if (!src?.length) {
    return "";
  }
  const links = src
    .map((id) => {
      const n = order.indexOf(id) + 1;
      return `<a href="#src-${n}" aria-label="${escapeHtml(source)} ${n}">${n}</a>`;
    })
    .join(" ");
  return `<sup class="ref">${links}</sup>`;
}

function blockHtml(block: Block, order: SourceId[], source: string): string {
  const refs = refsHtml(block.src, order, source);
  if (block.type === "p") {
    return `<p>${inlineHtml(block.text)}${refs}</p>`;
  }
  const note = refs ? `<p class="src">${escapeHtml(source)} ${refs}</p>` : "";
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
h1,h2,h3{color:var(--text);line-height:1.25;letter-spacing:-.02em}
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
sup.ref{font-size:.8rem;margin-left:.15rem;line-height:0}
sup.ref a{padding:0 .1rem}
.jobs,.cards{list-style:none;padding:0;display:grid;gap:.6rem}
.jobs{grid-template-columns:repeat(auto-fill,minmax(15rem,1fr))}
.jobs li,.cards li{margin:0}
.jobs a,.cards a{display:block;background:var(--surface);border:1px solid var(--line);border-radius:8px;text-decoration:none}
.jobs a{padding:.7rem .9rem;font-weight:600;height:100%}
.cards a{padding:1rem 1.15rem}
.cards strong{display:block;font-size:1.15rem;margin-bottom:.25rem}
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
  language?: string;
  alternates?: Record<string, string>;
  title: string;
  description: string;
  canonical?: string;
  markdown?: string;
  ogType?: string;
  head?: string;
  body: string;
};

const alternateLinks = (alternates: Record<string, string> = {}): string =>
  Object.entries(alternates)
    .map(
      ([language, href]) =>
        `<link rel="alternate" hreflang="${language}" href="${escapeHtml(href)}">`
    )
    .join("\n");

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
  return `<!doctype html><html lang="${opts.language ?? "en"}"><head>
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
${alternateLinks(opts.alternates)}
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
    alternateLinks(page.alternates),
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
  })
    .replace(HTML_LANG, `<html lang="${page.language ?? "en"}"`)
    .replace("</head>", () => `${extra}\n</head>`);
}

/** The translation is a file of the site. Null when it cannot be read now. */
async function readTexts(
  req: Request,
  language: string
): Promise<GuideTexts | null> {
  try {
    const res = await fetch(new URL(`/guide-texts/${language}.json`, req.url), {
      signal: AbortSignal.timeout(5000),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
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

function guidePage(original: Guide, words: Locale = ENGLISH): Page {
  const { language, t } = words;
  const guide = translate(original, words);
  const label = (english: string) => escapeHtml(t(english));
  const source = t(LABELS.source);
  const date = guideDay(guide.updated, language);
  const index = guidePath(language);
  const url = SITE + guidePath(language, guide.slug);
  const order = guideSources(guide);
  const toc = [
    ...guide.sections.map((s) => [s.id, s.heading]),
    ...(guide.faq.length ? [["faq", t(LABELS.questions)]] : []),
    ...(guide.jobs.length ? [["job-lists", t(LABELS.jobs)]] : []),
    ["sources", t(LABELS.sources)],
  ]
    .map(([id, label]) => `<li><a href="#${id}">${escapeHtml(label)}</a></li>`)
    .join("");
  const sections = guide.sections
    .map(
      (s) =>
        `<section id="${s.id}"><h2>${escapeHtml(s.heading)}</h2>${s.blocks
          .map((b) => blockHtml(b, order, source))
          .join("")}</section>`
    )
    .join("");
  const questions = guide.faq
    .map(
      (f) =>
        `<h3>${escapeHtml(f.q)}</h3><p>${inlineHtml(f.a)}${refsHtml(f.src, order, source)}</p>`
    )
    .join("");
  const faqHtml = questions
    ? `<section id="faq"><h2>${label(LABELS.questions)}</h2>${questions}</section>`
    : "";
  const jobs = guide.jobs
    .map(
      (j) =>
        `<li><a href="${escapeHtml(j.href)}">${escapeHtml(j.label)}</a></li>`
    )
    .join("");
  const jobsHtml = jobs
    ? `<section id="job-lists"><h2>${label(LABELS.jobs)}</h2><ul class="jobs">${jobs}</ul></section>`
    : "";
  const sources = order
    .map(
      (id, i) =>
        `<li id="src-${i + 1}"><a href="${escapeHtml(SOURCES[id].url)}">${escapeHtml(SOURCES[id].title)}</a></li>`
    )
    .join("");
  const sourcesHtml = order.length
    ? `<p>${escapeHtml(t(LABELS.sourcesIntro, { date }))}</p><ol lang="en">${sources}</ol>`
    : `<p>${label(LABELS.noSources)}</p>`;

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
      inLanguage: language,
      mainEntityOfPage: url,
      author: organization,
      publisher: organization,
    }),
    jsonLdTag(
      breadcrumbs([
        { name: "Home", url: `${SITE}/` },
        { name: t(LABELS.all), url: SITE + index },
        { name: guide.title, url },
      ])
    ),
    guide.faq.length
      ? jsonLdTag({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: guide.faq.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: plain(f.a) },
          })),
        })
      : "",
  ].join("\n");

  const body = `<article>
<p class="crumbs"><a href="${index}">${label(LABELS.all)}</a> / ${escapeHtml(guide.title)}</p>
<h1>${escapeHtml(guide.title)}</h1>
<p class="meta">${escapeHtml(t(LABELS.updated, { date }))} · <a href="#sources">${label(LABELS.sources)}</a></p>
<div class="answer">${guide.answer.map((b) => blockHtml(b, order, source)).join("")}</div>
<nav class="toc" aria-label="${label(LABELS.onThisPage)}"><strong>${label(LABELS.onThisPage)}</strong><ul>${toc}</ul></nav>
${sections}
${faqHtml}
${jobsHtml}
<section id="sources" class="sources"><h2>${label(LABELS.sources)}</h2>${sourcesHtml}</section>
<p class="note">${label(LABELS.disclaimer)}</p>
</article>`;

  return {
    language,
    alternates: guideAlternates(guide.slug),
    title: guide.title,
    description: guide.description,
    canonical: url,
    markdown: `${url}.md`,
    ogType: "article",
    head,
    body,
  };
}

function indexPage({ language, t }: Locale): Page {
  const url = SITE + guidePath(language);
  const title = t(LABELS.index);
  const description = t(LABELS.intro);
  const cards = GUIDES.map(
    (g) =>
      `<li><a href="${guidePath(language, g.slug)}"><strong>${escapeHtml(t(g.title))}</strong><span>${escapeHtml(t(g.description))}</span></a></li>`
  ).join("");
  return {
    language,
    alternates: guideAlternates(),
    title,
    description,
    canonical: url,
    head: jsonLdTag(
      breadcrumbs([
        { name: "Home", url: `${SITE}/` },
        { name: t(LABELS.all), url },
      ])
    ),
    body: `<h1>${escapeHtml(title)}</h1>
<p>${escapeHtml(description)}</p>
<ul class="cards">${cards}</ul>
<p class="note">${escapeHtml(t(LABELS.disclaimer))}</p>`,
  };
}

function blockMarkdown(
  block: Block,
  order: SourceId[],
  source: string
): string {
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
  return refs ? `${out}\n\n${source} ${refs}` : out;
}

export function renderGuideMarkdown(
  original: Guide,
  words: Locale = ENGLISH
): string {
  const { language, t } = words;
  const guide = translate(original, words);
  const source = t(LABELS.source);
  const date = guideDay(guide.updated, language);
  const order = guideSources(guide);
  const parts = [
    `# ${guide.title}`,
    `${t(LABELS.updated, { date })}. Canonical: ${SITE}${guidePath(language, guide.slug)}`,
    ...guide.answer.map((b) => blockMarkdown(b, order, source)),
    ...guide.sections.flatMap((s) => [
      `## ${s.heading}`,
      ...s.blocks.map((b) => blockMarkdown(b, order, source)),
    ]),
    ...(guide.faq.length ? [`## ${t(LABELS.questions)}`] : []),
    ...guide.faq.flatMap((f) => [
      `### ${f.q}`,
      blockMarkdown({ type: "p", text: f.a, src: f.src }, order, source),
    ]),
    ...(guide.jobs.length
      ? [
          `## ${t(LABELS.jobs)}`,
          guide.jobs
            .map((j) => `- [${j.label}](${absolute(j.href)})`)
            .join("\n"),
        ]
      : []),
    `## ${t(LABELS.sources)}`,
    order.length
      ? order
          .map(
            (id, i) => `${i + 1}. [${SOURCES[id].title}](${SOURCES[id].url})`
          )
          .join("\n")
      : t(LABELS.noSources),
    t(LABELS.disclaimer),
  ];
  return `${parts.join("\n\n")}\n`;
}

function renderIndexMarkdown({ language, t }: Locale): string {
  const list = GUIDES.map(
    (g) =>
      `- [${t(g.title)}](${SITE}${guidePath(language, g.slug)}.md): ${t(g.description)}`
  ).join("\n");
  return `# ${t(LABELS.index)}\n\n${t(LABELS.intro)}\n\n${list}\n\n${t(LABELS.disclaimer)}\n`;
}

function respond(
  body: string,
  markdown: boolean,
  status: number,
  canonical?: string,
  maxAge = status === 200 ? 3600 : 60
): Response {
  const headers: Record<string, string> = {
    "Content-Type": `${markdown ? "text/markdown" : "text/html"}; charset=utf-8`,
    "Cache-Control":
      maxAge > 60
        ? `public, s-maxage=${maxAge}, stale-while-revalidate=86400`
        : `public, s-maxage=${maxAge}`,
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
  const [, pathLanguage, pathSlug] = url.pathname.match(GUIDE_PATH) ?? [];
  const requested = url.searchParams.get("slug") ?? pathSlug ?? "";
  const language = url.searchParams.get("lang") ?? pathLanguage ?? "en";
  const suffixed = requested.endsWith(".md");
  const slug = suffixed ? requested.slice(0, -3) : requested;
  const markdown = suffixed || prefersMarkdown(req);
  const guide = findGuide(slug);

  if ((slug && !guide) || (language !== "en" && !isGuideLanguage(language))) {
    return notFound(req, markdown);
  }
  const texts = language === "en" ? null : await readTexts(req, language);
  // Without the translation: the English page, and another try in a minute.
  const words = texts ? locale(language, texts) : ENGLISH;
  const maxAge = words.language === language ? 3600 : 60;
  const canonical = SITE + guidePath(words.language, guide?.slug);
  if (markdown) {
    const body = guide
      ? renderGuideMarkdown(guide, words)
      : renderIndexMarkdown(words);
    return respond(body, true, 200, canonical, maxAge);
  }
  const page = guide ? guidePage(guide, words) : indexPage(words);
  return respond(await html(req, page), false, 200, canonical, maxAge);
}
