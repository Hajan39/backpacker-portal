import { mailService } from "./_mail.js";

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

export default function handler(_req: Request): Promise<Response> {
  return healthResponse();
}
