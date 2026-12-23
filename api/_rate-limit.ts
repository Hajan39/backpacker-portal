// Simple in-memory sliding window rate limiter for Edge Functions
// Note: state resets on cold starts / across instances — good enough for burst protection

type RateLimitEntry = { count: number; resetAt: number };
const store = new Map<string, RateLimitEntry>();

const WINDOW_MS = 60_000; // 1 minute window
const MAX_REQUESTS: Record<string, number> = {
  contact: 3, // 3 contact form submissions per IP per minute
  mcp: 60, // MCP calls; assistants make several per question
  notify: 20, // one member's offers, messages and applications per minute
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
