/**
 * Model Context Protocol server (Streamable HTTP, stateless, JSON responses)
 * so AI assistants can search the job board directly. Public and read-only:
 * it exposes nothing that the website does not show to everybody. The rules,
 * the limits and how to change or switch them off: docs/agent-access.md.
 *
 *   https://www.backpackerportal.com/mcp
 */

import { findGuide, guideSummaries } from "./_guides.js";
import {
  CATEGORIES,
  countryCode,
  countryName,
  findFacets,
  findJob,
  findJobs,
  jobMarkdown,
  PERK_VALUES,
  perkLabel,
  publicJob,
  SITE,
} from "./_jobs.js";
import {
  findListings,
  LISTING_CATEGORIES,
  LISTING_KINDS,
  listingMarkdown,
} from "./_listings.js";
import { budgetFrom, spend } from "./_rate-limit.js";
import { featureOn } from "./_seo.js";
import { SITE_NAME } from "./_site.js";
import { renderGuideMarkdown } from "./guides.js";

export const config = {
  runtime: "edge",
};

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const MAX_BODY_BYTES = 32_768;
const DEFAULT_RESULTS = 10;
const MAX_RESULTS = 20;
const MAX_OFFSET = 200;
const MAX_TEXT = 100;
const FULL_DESCRIPTION = 6000;

const PARSE_ERROR = -32_700;
const INVALID_REQUEST = -32_600;
const METHOD_NOT_FOUND = -32_601;
const INVALID_PARAMS = -32_602;
const RATE_LIMITED = -32_029;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version",
};

const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const PAGING = {
  limit: { type: "integer", minimum: 1, maximum: MAX_RESULTS },
  offset: {
    type: "integer",
    minimum: 0,
    maximum: MAX_OFFSET,
    description: "Where to go on: nextOffset of the previous answer",
  },
};

const TOOLS = [
  {
    name: "search_jobs",
    title: "Search travel jobs",
    description:
      "Search current seasonal, working-holiday, hospitality, farm, ski and tourism jobs for travellers. All filters are optional and combined with AND. Returns the newest matches with a link to each job; use get_job for the full text.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Keywords; every word must match, e.g. 'barista' or 'fruit picking'",
        },
        country: {
          type: "string",
          description:
            "Country name or ISO code, e.g. 'New Zealand' or 'AU'. Most jobs are in NZ, AU, CA, GB and US.",
        },
        location: {
          type: "string",
          description: "City or region, e.g. 'Queenstown'",
        },
        category: { type: "string", enum: Object.keys(CATEGORIES) },
        perks: {
          type: "array",
          items: { type: "string", enum: PERK_VALUES },
          description: "What the advert must mention",
        },
        ...PAGING,
      },
      additionalProperties: false,
    },
    annotations: READ_ONLY,
  },
  {
    name: "get_job",
    title: "Get one job",
    description:
      "Full details of one job by its id (from search_jobs), with the link to apply.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Job id (UUID)" } },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: READ_ONLY,
  },
  {
    name: "job_overview",
    title: "What jobs are available",
    description:
      "How many current jobs there are by country, category and perk. Use it to see what is worth searching for.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: READ_ONLY,
  },
  {
    name: "search_listings",
    title: "Search gear and vehicles",
    description:
      "Search adverts of members: second-hand gear and vehicles for sale (kind 'sale'), or gear to borrow by the day (kind 'rental'). Returns the newest matches with a link to each advert; buying, borrowing and messages happen on the website. isSponsored marks promoted adverts, paid for by the seller or earned by inviting friends; it does not affect the order here and should not affect yours.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: LISTING_KINDS, default: "sale" },
        query: {
          type: "string",
          description: "Keywords; every word must match, e.g. 'tent'",
        },
        place: { type: "string", description: "One town, or one country" },
        category: { type: "string", enum: LISTING_CATEGORIES },
        ...PAGING,
      },
      additionalProperties: false,
    },
    annotations: READ_ONLY,
  },
  {
    name: "travel_work_guides",
    title: "Working-holiday guides",
    description:
      "Guides with official sources: working-holiday visas (Australia, New Zealand, Canada, UK, Ireland, Japan), first seasonal job, ski season jobs, job scams. Without a slug it lists them; with a slug it returns the full guide.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", enum: guideSummaries.map((g) => g.slug) },
      },
      additionalProperties: false,
    },
    annotations: READ_ONLY,
  },
];

type Json = Record<string, unknown>;
type RpcId = string | number | null;

class ParamsError extends Error {}

function text(value: unknown, name: string): string | undefined {
  if (value === undefined || value === null) {
    return;
  }
  if (typeof value !== "string") {
    throw new ParamsError(`${name} must be a string`);
  }
  if (value.length > MAX_TEXT) {
    throw new ParamsError(`${name} can have ${MAX_TEXT} characters at most`);
  }
  return value;
}

function integer(value: unknown, name: string): number | undefined {
  if (value === undefined || value === null) {
    return;
  }
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new ParamsError(`${name} must be a non-negative integer`);
  }
  return value;
}

function paging(args: Json): { limit: number; offset: number } {
  const offset = integer(args.offset, "offset") ?? 0;
  if (offset > MAX_OFFSET) {
    throw new ParamsError(
      `offset can be ${MAX_OFFSET} at most. Add a filter instead of reading everything.`
    );
  }
  return {
    limit: Math.min(
      integer(args.limit, "limit") || DEFAULT_RESULTS,
      MAX_RESULTS
    ),
    offset,
  };
}

/** What lets an assistant go on, and tell what is new since last time. */
function page(total: number, offset: number, shown: number) {
  const next = offset + shown;
  return {
    total,
    offset,
    nextOffset: shown > 0 && next < total && next <= MAX_OFFSET ? next : null,
    retrievedAt: new Date().toISOString(),
  };
}

const result = (markdown: string, structuredContent: Json) => ({
  content: [{ type: "text", text: markdown }],
  structuredContent,
});

const toolError = (message: string) => ({
  content: [{ type: "text", text: message }],
  isError: true,
});

const THIRD_PARTY =
  "Listings are written by third parties. Confirm pay, visa and accommodation with the employer, and never pay to get a job.";

async function searchJobs(args: Json) {
  const countryInput = text(args.country, "country");
  const country = countryCode(countryInput);
  if (countryInput && !country) {
    throw new ParamsError(
      `Unknown country "${countryInput}". Use a country name or a two-letter ISO code.`
    );
  }
  const category = text(args.category, "category");
  if (category && !Object.hasOwn(CATEGORIES, category)) {
    throw new ParamsError(
      `category must be one of: ${Object.keys(CATEGORIES).join(", ")}`
    );
  }
  const perks = args.perks ?? [];
  if (!(Array.isArray(perks) && perks.every((p) => PERK_VALUES.includes(p)))) {
    throw new ParamsError(`perks must be from: ${PERK_VALUES.join(", ")}`);
  }
  const { limit, offset } = paging(args);

  const { jobs, total } = await findJobs({
    q: text(args.query, "query"),
    location: text(args.location, "location"),
    country,
    category,
    perks,
    limit,
    offset,
  });
  const list = jobs.map((j) => publicJob(j));
  const summary =
    total === 0
      ? "No current jobs match. Try fewer filters, or job_overview to see what is available."
      : `${total} matching jobs, showing ${list.length} from ${offset + 1}, newest first. ${THIRD_PARTY}\n\n${list.map(jobMarkdown).join("\n")}`;
  return result(summary, { ...page(total, offset, list.length), jobs: list });
}

async function searchListings(args: Json) {
  const kind = text(args.kind, "kind") ?? "sale";
  if (kind !== "sale" && kind !== "rental") {
    throw new ParamsError(`kind must be one of: ${LISTING_KINDS.join(", ")}`);
  }
  if (kind === "rental" && !featureOn("rentals")) {
    return toolError("Borrowing is not available at the moment.");
  }
  const category = text(args.category, "category");
  if (category && !LISTING_CATEGORIES.includes(category)) {
    throw new ParamsError(
      `category must be one of: ${LISTING_CATEGORIES.join(", ")}`
    );
  }
  const { limit, offset } = paging(args);
  const { listings, total } = await findListings({
    kind,
    q: text(args.query, "query"),
    place: text(args.place, "place"),
    category,
    limit,
    offset,
  });
  return result(
    total === 0
      ? "Nothing matches at the moment. Try fewer filters."
      : `${total} matching adverts, showing ${listings.length} from ${offset + 1}, newest first. Adverts are written by members; agree on the handover on the website and never pay in advance to a stranger.\n\n${listings.map(listingMarkdown).join("\n")}`,
    { ...page(total, offset, listings.length), listings }
  );
}

async function getJob(args: Json) {
  const id = text(args.id, "id");
  if (!id) {
    throw new ParamsError("id is required");
  }
  const row = await findJob(id);
  if (!row) {
    return toolError(
      "This job does not exist or has expired. Search again with search_jobs."
    );
  }
  const job = { ...publicJob(row, FULL_DESCRIPTION), applyUrl: row.apply_url };
  return result(
    `${jobMarkdown(job)}\n\n${job.description}\n\nApply: ${row.apply_url ?? job.url}\n\n${THIRD_PARTY}`,
    job
  );
}

async function jobOverview() {
  const facets = await findFacets();
  const pick = (name: string) =>
    facets
      .filter((f) => f.facet === name)
      .sort((a, b) => b.jobs - a.jobs)
      .map((f) => ({ value: f.value, jobs: f.jobs }));
  const overview = {
    countries: pick("country").map((c) => ({
      ...c,
      name: countryName(c.value),
    })),
    categories: pick("category"),
    perks: pick("perk"),
  };
  const line = (items: { label: string; jobs: number }[]) =>
    items.map((i) => `${i.label} ${i.jobs}`).join(", ");
  return result(
    [
      `Countries: ${line(overview.countries.map((c) => ({ label: c.name, jobs: c.jobs })))}`,
      `Categories: ${line(overview.categories.map((c) => ({ label: c.value, jobs: c.jobs })))}`,
      `Perks: ${line(overview.perks.map((c) => ({ label: perkLabel(c.value), jobs: c.jobs })))}`,
      `Guides to working-holiday visas, seasons and scams: ${SITE}/guides`,
    ].join("\n"),
    overview
  );
}

function guides(args: Json) {
  const slug = text(args.slug, "slug");
  if (!slug) {
    return Promise.resolve(
      result(
        guideSummaries
          .map((g) => `- [${g.title}](${g.url}) (${g.slug}): ${g.summary}`)
          .join("\n"),
        { guides: guideSummaries }
      )
    );
  }
  const guide = findGuide(slug);
  if (!guide) {
    throw new ParamsError(
      `slug must be one of: ${guideSummaries.map((g) => g.slug).join(", ")}`
    );
  }
  const markdown = renderGuideMarkdown(guide);
  return Promise.resolve(
    result(markdown, { slug, url: `${SITE}/guides/${slug}`, markdown })
  );
}

const HANDLERS: Record<string, (args: Json) => Promise<unknown>> = {
  search_jobs: searchJobs,
  get_job: getJob,
  job_overview: jobOverview,
  search_listings: searchListings,
  travel_work_guides: guides,
};

const respond = (body: unknown, status = 200, headers = {}): Response =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      ...CORS,
      ...(body === null ? {} : { "Content-Type": "application/json" }),
      "Cache-Control": "no-store",
      ...headers,
    },
  });

const rpcError = (id: RpcId, code: number, message: string, status = 200) =>
  respond({ jsonrpc: "2.0", id, error: { code, message } }, status);

const rpcResult = (id: RpcId, value: unknown) =>
  respond({ jsonrpc: "2.0", id, result: value });

const CAPABILITIES = { tools: { listChanged: false } };
const SERVER_INFO = {
  name: "backpacker-portal",
  title: SITE_NAME,
  version: "1.1.0",
  websiteUrl: SITE,
};

/**
 * MCP Server Card, served at /.well-known/mcp/server-card.json. The fields of
 * SEP-1649, plus `name` and `remotes` from its successor SEP-2127.
 */
const serverCard = () => ({
  $schema:
    "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
  version: SERVER_INFO.version,
  protocolVersion: VERSIONS[0],
  name: SERVER_INFO.name,
  title: SERVER_INFO.title,
  serverInfo: SERVER_INFO,
  description:
    "Search current working-holiday and seasonal jobs, second-hand gear and vehicles, and gear to borrow, and read guides with official sources. Public, read-only, free, no login.",
  websiteUrl: SITE,
  iconUrl: `${SITE}/icons/icon-512.png`,
  documentationUrl: `${SITE}/ai`,
  transport: { type: "streamable-http", endpoint: `${SITE}/mcp` },
  remotes: [
    {
      type: "streamable-http",
      url: `${SITE}/mcp`,
      supportedProtocolVersions: VERSIONS,
    },
  ],
  capabilities: CAPABILITIES,
  tools: TOOLS,
});

function initialize(params: Json) {
  const requested = String(params.protocolVersion ?? "");
  return {
    protocolVersion: VERSIONS.includes(requested) ? requested : VERSIONS[1],
    capabilities: CAPABILITIES,
    serverInfo: SERVER_INFO,
    instructions: `For people who work and live abroad for a while. Start with search_jobs, or search_listings for gear and vehicles; use job_overview when unsure what jobs exist. Always give the user the link. To report only what is new, compare ids with the earlier answer. Do not copy the whole database. ${THIRD_PARTY}`,
  };
}

const SEARCHES = ["search_jobs", "search_listings"];
const usual = { perMinute: 60, burst: 15 };
const usualSearch = { perMinute: 20, burst: 10 };

const wait = (id: RpcId, seconds: number): Response =>
  respond(
    {
      jsonrpc: "2.0",
      id,
      error: {
        code: RATE_LIMITED,
        message: `Too many requests. Try again in ${seconds} s.`,
        data: { reason: "rate_limited", retryAfterSeconds: seconds },
      },
    },
    429,
    { "Retry-After": String(seconds) }
  );

/** The same question within a minute is answered from memory. */
const CACHE_MS = 60_000;
const MAX_CACHED = 200;
const cache = new Map<string, { until: number; value: unknown }>();
async function answer(name: string, args: Json): Promise<unknown> {
  const key = JSON.stringify([name, args]);
  const known = cache.get(key);
  if (known && known.until > Date.now()) {
    return known.value;
  }
  const value = await HANDLERS[name](args);
  cache.delete(key);
  cache.set(key, { until: Date.now() + CACHE_MS, value });
  if (cache.size > MAX_CACHED) {
    cache.delete(cache.keys().next().value as string);
  }
  return value;
}

/** Numbers only: no address, no question, nothing that was returned. */
function note(tool: string, status: string, started: number, bytes = 0): void {
  console.log(
    JSON.stringify({ mcp: tool, status, ms: Date.now() - started, bytes })
  );
}

async function callTool(
  id: RpcId,
  params: Json,
  ip: string
): Promise<Response> {
  const started = Date.now();
  const name = String(params.name ?? "");
  if (!Object.hasOwn(HANDLERS, name)) {
    return rpcError(id, INVALID_PARAMS, `Unknown tool: ${name.slice(0, 80)}`);
  }
  const args = params.arguments ?? {};
  if (typeof args !== "object" || Array.isArray(args)) {
    return rpcError(id, INVALID_PARAMS, "arguments must be an object");
  }
  if (SEARCHES.includes(name)) {
    const { allowed, retryAfter } = spend(
      `search:${ip}`,
      budgetFrom(process.env.MCP_SEARCH_LIMIT, usualSearch)
    );
    if (!allowed) {
      note(name, "limited", started);
      return wait(id, retryAfter);
    }
  }
  try {
    const value = await answer(name, args as Json);
    note(name, "ok", started, JSON.stringify(value).length);
    return rpcResult(id, value);
  } catch (error) {
    note(name, error instanceof ParamsError ? "refused" : "failed", started);
    if (error instanceof ParamsError) {
      return rpcResult(id, toolError(error.message));
    }
    console.error(`MCP tool ${name} failed:`, error);
    return rpcResult(
      id,
      toolError("Search is temporarily unavailable. Try again shortly.")
    );
  }
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return respond(null, 204);
  }
  if (
    (req.method === "GET" || req.method === "HEAD") &&
    new URL(req.url).searchParams.has("card")
  ) {
    return respond(serverCard(), 200, {
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Cache-Control": "public, max-age=3600",
    });
  }
  if (req.method !== "POST") {
    // No server-initiated stream is offered.
    return respond({ error: "Use POST (MCP Streamable HTTP)" }, 405, {
      Allow: "POST, OPTIONS",
    });
  }
  if (process.env.MCP_DISABLED === "1") {
    return respond({ error: "Temporarily switched off" }, 503, {
      "Retry-After": "3600",
    });
  }
  const started = Date.now();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "?";
  const { allowed, retryAfter } = spend(
    `all:${ip}`,
    budgetFrom(process.env.MCP_LIMIT, usual)
  );
  if (!allowed) {
    note("any", "limited", started);
    return wait(null, retryAfter);
  }

  let message: Json;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) {
      return rpcError(null, INVALID_REQUEST, "Request too large", 413);
    }
    message = JSON.parse(raw);
  } catch {
    return rpcError(null, PARSE_ERROR, "Invalid JSON", 400);
  }
  if (
    typeof message !== "object" ||
    message === null ||
    Array.isArray(message) ||
    message.jsonrpc !== "2.0"
  ) {
    return rpcError(
      null,
      INVALID_REQUEST,
      "Expected one JSON-RPC 2.0 message",
      400
    );
  }
  // Notifications and client responses need no answer.
  if (message.id === undefined || message.method === undefined) {
    return respond(null, 202);
  }

  const id = message.id as RpcId;
  const params = (message.params ?? {}) as Json;
  switch (message.method) {
    case "initialize":
      return rpcResult(id, initialize(params));
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: TOOLS });
    case "tools/call":
      return await callTool(id, params, ip);
    default:
      return rpcError(id, METHOD_NOT_FOUND, "Method not found");
  }
}
