/**
 * Daily Vercel cron: a real query keeps the Supabase project from pausing, and
 * a 503 makes a failing database visible in the cron logs.
 */
import { healthResponse } from "./health.js";

export const config = {
  runtime: "edge",
};

export default function handler(_req: Request): Promise<Response> {
  return healthResponse();
}
