// Simple in-memory sliding window rate limiter for Edge Functions
// Note: state resets on cold starts / across instances — good enough for burst protection

type RateLimitEntry = { count: number; resetAt: number };
const store = new Map<string, RateLimitEntry>();

const WINDOW_MS = 60_000; // 1 minute window
const MAX_REQUESTS: Record<string, number> = {
  contact: 3, // 3 contact form submissions per IP per minute
  notify: 20, // one member's offers, messages and applications per minute
  boost: 40, // questions of one member about their payments per minute
  default: 10,
};

export function checkRateLimit(
  ip: string,
  type: string
): { allowed: boolean; retryAfter: number } {
  const key = `${type}:${ip}`;
  const limit = MAX_REQUESTS[type] ?? MAX_REQUESTS.default;
  const now = Date.now();

  const entry = store.get(key);
  if (!entry || now >= entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfter: 0 };
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      retryAfter: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count++;
  return { allowed: true, retryAfter: 0 };
}

// Clean up stale entries periodically (every ~100 calls)
let callCount = 0;
export function cleanupStore(): void {
  callCount++;
  if (callCount % 100 !== 0) {
    return;
  }
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now >= entry.resetAt) {
      store.delete(key);
    }
  }
}

/**
 * A bucket that refills steadily: a short burst passes, a long stream does
 * not. Numbers can be changed without a release through the environment.
 */
export type Budget = { perMinute: number; burst: number };
const buckets = new Map<string, { tokens: number; at: number }>();
const MAX_BUCKETS = 10_000;

export const budgetFrom = (
  value: string | undefined,
  usual: Budget
): Budget => {
  const [perMinute, burst] = (value ?? "").split("/").map(Number);
  return perMinute > 0 && burst >= 1 ? { perMinute, burst } : usual;
};

export function spend(
  key: string,
  { perMinute, burst }: Budget
): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const last = buckets.get(key) ?? { tokens: burst, at: now };
  const tokens = Math.min(
    burst,
    last.tokens + ((now - last.at) / WINDOW_MS) * perMinute
  );
  if (tokens < 1) {
    return {
      allowed: false,
      retryAfter: Math.ceil(((1 - tokens) / perMinute) * 60),
    };
  }
  // The oldest goes first, so a flood of addresses cannot fill the memory.
  buckets.delete(key);
  buckets.set(key, { tokens: tokens - 1, at: now });
  if (buckets.size > MAX_BUCKETS) {
    buckets.delete(buckets.keys().next().value as string);
  }
  return { allowed: true, retryAfter: 0 };
}
