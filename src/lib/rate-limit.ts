interface RateLimitEntry {
  failures: number[];
  blockedUntil?: number;
}

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_STORE_ENTRIES = 10_000;

const globalForRateLimit = globalThis as unknown as {
  __loginRateLimitStore?: Map<string, RateLimitEntry>;
};

const store =
  globalForRateLimit.__loginRateLimitStore ??
  (globalForRateLimit.__loginRateLimitStore = new Map<string, RateLimitEntry>());

function prune(entry: RateLimitEntry, now: number): RateLimitEntry {
  const fresh = entry.failures.filter((ts) => now - ts < WINDOW_MS);
  const blockedUntil =
    entry.blockedUntil && entry.blockedUntil > now ? entry.blockedUntil : undefined;
  return { failures: fresh, blockedUntil };
}

function enforceCapacity(now: number): void {
  if (store.size < MAX_STORE_ENTRIES) return;
  for (const [k, entry] of store.entries()) {
    const pruned = prune(entry, now);
    if (pruned.failures.length === 0 && !pruned.blockedUntil) {
      store.delete(k);
    }
  }
  while (store.size >= MAX_STORE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (!oldestKey) break;
    store.delete(oldestKey);
  }
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const current = store.get(key);
  if (!current) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const pruned = prune(current, now);
  if (pruned.failures.length === 0 && !pruned.blockedUntil) {
    store.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }
  store.set(key, pruned);

  if (pruned.blockedUntil && pruned.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((pruned.blockedUntil - now) / 1000),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(key: string): {
  blocked: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  enforceCapacity(now);
  const current = store.get(key) ?? { failures: [] };
  const pruned = prune(current, now);
  pruned.failures.push(now);

  if (pruned.failures.length >= MAX_ATTEMPTS) {
    pruned.blockedUntil = now + BLOCK_MS;
    store.set(key, pruned);
    return {
      blocked: true,
      remainingAttempts: 0,
      retryAfterSeconds: Math.ceil(BLOCK_MS / 1000),
    };
  }

  store.set(key, pruned);
  return {
    blocked: false,
    remainingAttempts: MAX_ATTEMPTS - pruned.failures.length,
    retryAfterSeconds: 0,
  };
}

export function clearLoginFailures(key: string): void {
  store.delete(key);
}
