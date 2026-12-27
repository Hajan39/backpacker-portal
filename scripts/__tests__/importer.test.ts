import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWithRetry, isBlocked, retryAfterMs } from "../shared/http.ts";
import { buildJobRow, importJobs } from "../shared/job-importer.ts";
import { parseSalary, pickFullTitle } from "../shared/parsing-utils.ts";
import { formatSummary, isSourceFailure } from "../shared/results.ts";
import type { ScrapedJob, SourceBatch } from "../shared/types.ts";

afterEach(() => vi.unstubAllGlobals());

const job: ScrapedJob = {
  externalId: "x-1",
  title: "Fruit Picker",
  company: "Unknown Company",
  location: "Napier",
  description: "Pick fruit",
  salaryText: null,
  salaryAmount: null,
  salaryCurrency: "NZD",
  salaryFrequency: "hourly",
  category: "agriculture",
  duration: "1-3 months",
  employmentType: null,
  accommodation: false,
  sourceUrl: "https://example.com/1",
  postedDate: null,
  tags: [],
};

const batch: SourceBatch = {
  source: "adzuna",
  jobs: [job],
  fetched: 1,
  skipped: 0,
  errors: [],
};

type Reply = {
  data?: unknown;
  error?: { code?: string; message: string } | null;
};

/** Records every query and answers it from `reply`. */
function fakeSupabase(reply: (op: string) => Reply) {
  const ops: { op: string; value: unknown; where: object }[] = [];
  const answer = (op: string, value: unknown, where = {}) => {
    ops.push({ op, value, where });
    return { data: null, error: null, ...reply(op) };
  };
  const from = (table: string) => {
    let op = `${table}.select`;
    let value: unknown;
    const where: Record<string, unknown> = {};
    const chain: Record<string, unknown> = {
      then: (resolve: (r: Reply) => void) => resolve(answer(op, value, where)),
      eq: (column: string, wanted: unknown) => {
        where[column] = wanted;
        return chain;
      },
    };
    for (const method of ["select", "single", "maybeSingle"]) {
      chain[method] = () => chain;
    }
    for (const method of ["insert", "update", "upsert", "delete"]) {
      chain[method] = (v: unknown) => {
        op = `${table}.${method}`;
        value = v;
        return chain;
      };
    }
    return chain;
  };
  const rpc = (name: string, args: unknown) =>
    Promise.resolve(answer(`rpc.${name}`, args));
  return { ops, client: { from, rpc } as unknown as SupabaseClient };
}

const geocoder = {
  geocode: async () => ({ latitude: 1, longitude: 2 }),
  stats: { lookups: 0, errors: [], stopped: false },
};

const run = (reply: (op: string) => Reply) => {
  const db = fakeSupabase(reply);
  return importJobs(batch, false, { supabase: db.client, geocoder }).then(
    (result) => ({ result, ops: db.ops.map((o) => o.op), raw: db.ops })
  );
};

describe("importJobs", () => {
  it("treats a failed lookup as a failure, not as a new item", async () => {
    const { result, ops } = await run(() => ({
      error: { message: "down" },
    }));
    expect(result.failed).toBe(1);
    expect(ops).toEqual(["imported_jobs.select"]);
  });

  it("refreshes an item whose job exists", async () => {
    const { result, ops, raw } = await run((op) =>
      op === "imported_jobs.select"
        ? { data: { job_id: "j1", status: "imported" } }
        : {}
    );
    expect(result.refreshed).toBe(1);
    expect(ops).toEqual([
      "imported_jobs.select",
      "jobs.update",
      "imported_jobs.update",
    ]);
    // Another feed may use the same number.
    const item = { external_id: "x-1", source: "adzuna" };
    expect(raw.map(({ where }) => where)).toEqual([item, { id: "j1" }, item]);
    const { valid_until } = raw[1].value as { valid_until: string };
    expect(Date.parse(valid_until)).toBeGreaterThan(Date.now());
  });

  it.each(["failed", "imported"])(
    "re-creates a %s item whose job is gone",
    async (status) => {
      const { result, raw } = await run((op) => {
        if (op === "imported_jobs.select") {
          return { data: { job_id: null, status } };
        }
        return { data: "new-id" };
      });
      expect(result.imported).toBe(1);
      expect(raw[1].op).toBe("rpc.import_job");
      expect(raw[1].value).toMatchObject({
        p_job: { latitude: 1, longitude: 2, company: "" },
      });
    }
  );

  it("leaves a removed item alone", async () => {
    const { result, ops } = await run(() => ({
      data: { job_id: null, status: "skipped" },
    }));
    expect(result.skipped).toBe(1);
    expect(ops).toHaveLength(1);
  });

  it("falls back to two writes only when the function is missing", async () => {
    const { result, ops } = await run((op) => {
      if (op === "rpc.import_job") {
        return { error: { code: "PGRST202", message: "missing" } };
      }
      return op === "jobs.insert" ? { data: { id: "j2" } } : {};
    });
    expect(result.imported).toBe(1);
    expect(ops.slice(2)).toEqual(["jobs.insert", "imported_jobs.upsert"]);
  });

  it("records other function errors without using the fallback", async () => {
    const { result, ops } = await run((op) =>
      op === "rpc.import_job" ? { error: { message: "boom" } } : {}
    );
    expect(result.failed).toBe(1);
    expect(ops.slice(2)).toEqual(["imported_jobs.upsert"]);
  });
});

describe("data quality", () => {
  it("leaves salary_amount NULL when unknown", () => {
    expect(buildJobRow(job, "a")).toMatchObject({
      salary: 0,
      salary_amount: null,
      salary_currency: null,
      salary_frequency: null,
    });
    expect(parseSalary("").amount).toBeNull();
  });

  it("restores shortened titles", () => {
    expect(
      pickFullTitle("Fruit Pickers Wanted In Hawk", [
        "Fruit Pickers Wanted In Hawkes Bay - BackpackerBoard",
        "Something else entirely and much longer",
      ])
    ).toBe("Fruit Pickers Wanted In Hawkes Bay");
    expect(pickFullTitle("Part-time Barista", [])).toBe("Part-time Barista");
  });
});

describe("results", () => {
  const ok = {
    source: "a",
    fetched: 1,
    imported: 1,
    refreshed: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  };

  it("fails on errors, failures and empty feeds", () => {
    expect(isSourceFailure(ok)).toBe(false);
    expect(isSourceFailure({ ...ok, fetched: 0 })).toBe(true);
    expect(isSourceFailure({ ...ok, failed: 1 })).toBe(true);
    expect(isSourceFailure({ ...ok, errors: ["x"] })).toBe(true);
    expect(formatSummary([{ ...ok, fetched: 0 }])).toContain("FAILED");
  });
});

describe("fetchWithRetry", () => {
  it("retries once, waiting for Retry-After", async () => {
    const waits: number[] = [];
    const fetchImpl = vi.fn(
      async () =>
        new Response("", { status: 429, headers: { "Retry-After": "3" } })
    );
    const res = await fetchWithRetry(
      "https://example.com",
      {},
      {
        fetchImpl: fetchImpl as unknown as typeof fetch,
        sleep: async (ms) => {
          waits.push(ms);
        },
      }
    );
    expect(res.status).toBe(429);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(waits).toEqual([3000]);
  });

  it("parses Retry-After and recognises blocks", () => {
    expect(retryAfterMs("Thu, 01 Jan 1970 00:00:05 GMT", 0)).toBe(5000);
    expect(retryAfterMs(null)).toBeNull();
    expect(isBlocked(403)).toBe(true);
    expect(isBlocked(200, "Just a moment...")).toBe(true);
    expect(isBlocked(200, "Jobs")).toBe(false);
  });
});

describe("source adapters", () => {
  it("report HTTP errors and refusals instead of returning nothing", async () => {
    vi.stubEnv("ADZUNA_APP_ID", "id");
    vi.stubEnv("ADZUNA_APP_KEY", "key");
    const { fetchAdzunaJobs } = await import("../job-scrapers/api/adzuna.ts");
    const { fetchRemoteOKJobs } = await import(
      "../job-scrapers/api/remoteok.ts"
    );
    const deps = {
      fetchImpl: (async () =>
        new Response("", { status: 403 })) as unknown as typeof fetch,
      sleep: async () => undefined,
    };
    const adzuna = await fetchAdzunaJobs(5, deps);
    const remoteok = await fetchRemoteOKJobs(deps);
    expect(adzuna.errors).toHaveLength(2);
    expect(remoteok.errors).toEqual(["HTTP 403; source skipped"]);
    vi.unstubAllEnvs();
  });
});
