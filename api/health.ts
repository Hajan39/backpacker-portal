import { mailService, mailState } from "./_mail.js";
import { memberOf } from "./_member.js";
import { checkRateLimit, cleanupStore } from "./_rate-limit.js";
import { setupState } from "./_setup.js";

export const config = {
  runtime: "edge",
};

const TIMEOUT_MS = 8000;

/**
 * True when the database answers a real query. A request to the REST root
 * succeeds even when Postgres is paused or broken, so query an actual table.
 */
export async function isDatabaseHealthy(): Promise<boolean> {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!(supabaseUrl && supabaseKey)) {
    console.error("Health check: missing Supabase config");
    return false;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/jobs?select=id&limit=1`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
        signal: controller.signal,
      }
    );
    if (!response.ok) {
      console.error(`Health check: database returned ${response.status}`);
    }
    return response.ok;
  } catch (error) {
    console.error("Health check: database unreachable", error);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function healthResponse(): Promise<Response> {
  const ok = await isDatabaseHealthy();
  return new Response(
    JSON.stringify({
      ok,
      // Which e-mail service is set up; says nothing about delivery.
      mail: mailService() ?? "off",
      timestamp: new Date().toISOString(),
    }),
    {
      status: ok ? 200 : 503,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    }
  );
}

/**
 * The daily Vercel cron calls it too: a real query keeps the Supabase project
 * from pausing, and a 503 makes a failing database visible in the cron logs.
 */

/** /health?mail asks the e-mail service whether it would send for us. */
async function mailHealth(req: Request): Promise<Response> {
  cleanupStore();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "?";
  const { allowed, retryAfter } = checkRateLimit(ip, "health");
  return new Response(
    JSON.stringify(
      allowed
        ? { mail: mailService() ?? "off", sender: await mailState() }
        : { error: "Too many requests" }
    ),
    {
      status: allowed ? 200 : 429,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        ...(allowed ? {} : { "Retry-After": String(retryAfter) }),
      },
    }
  );
}

/** /health?setup tells moderators what is still to be set up. */
async function setupHealth(req: Request): Promise<Response> {
  const reply = (body: unknown, status: number) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  try {
    const member = await memberOf(req);
    if (!member?.admin) {
      return reply({ error: "Forbidden" }, member ? 403 : 401);
    }
    return reply(await setupState(), 200);
  } catch (error) {
    console.error("Setup overview failed:", error);
    return reply({ error: "failed" }, 502);
  }
}

export default function handler(req: Request): Promise<Response> {
  const { searchParams } = new URL(req.url);
  if (searchParams.has("setup")) {
    return setupHealth(req);
  }
  if (searchParams.has("mail")) {
    return mailHealth(req);
  }
  return healthResponse();
}
