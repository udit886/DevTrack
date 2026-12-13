// ============================================================================
// DevTrack — In-Memory TTL Cache
// Caches expensive external API responses (LeetCode, Codeforces, etc.)
// with configurable time-to-live per cache key.
// ============================================================================

interface CacheEntry<T> {
  data: T
  expiresAt: number
}

class TTLCache {
  private store = new Map<string, CacheEntry<unknown>>()

  /**
   * Get a cached value if it exists and hasn't expired.
   */
  get<T>(key: string): T | null {
    const entry = this.store.get(key) as CacheEntry<T> | undefined
    if (!entry) return null

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key)
      return null
    }

    return entry.data
  }

  /**
   * Set a value in the cache with a TTL in seconds.
   */
  set<T>(key: string, data: T, ttlSeconds: number): void {
    this.store.set(key, {
      data,
      expiresAt: Date.now() + ttlSeconds * 1000,
    })
  }

  /**
   * Invalidate a specific cache key.
   */
  invalidate(key: string): void {
    this.store.delete(key)
  }

  /**
   * Invalidate all cache keys matching a prefix.
   */
  invalidatePrefix(prefix: string): void {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key)
      }
    }
  }

  /**
   * Clear the entire cache.
   */
  clear(): void {
    this.store.clear()
  }

  /**
   * Get the number of entries in the cache.
   */
  get size(): number {
    return this.store.size
  }
}

// Singleton cache instance
const globalForCache = globalThis as unknown as {
  __devtrack_cache?: TTLCache
}

export const cache = globalForCache.__devtrack_cache ?? new TTLCache()

if (process.env.NODE_ENV !== "production") {
  globalForCache.__devtrack_cache = cache
}

// ---------------------------------------------------------------------------
// Cache TTLs (in seconds)
// ---------------------------------------------------------------------------

export const CACHE_TTL = {
  CONTESTS: 15 * 60,         // 15 minutes
  HACKATHONS: 15 * 60,       // 15 minutes
  CODING_STATS: 5 * 60,      // 5 minutes
  AI_SUMMARY: 2 * 60,        // 2 minutes
  CALENDAR: 3 * 60,          // 3 minutes
} as const

// ---------------------------------------------------------------------------
// Fetch Helper with Timeout and Retry
// ---------------------------------------------------------------------------

interface FetchWithTimeoutOptions {
  timeoutMs?: number
  retries?: number
  retryDelayMs?: number
}

/**
 * Fetch wrapper with:
 * - AbortController-based timeout (default 10s)
 * - Retry with exponential backoff (default 1 retry)
 */
export async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  options?: FetchWithTimeoutOptions
): Promise<Response> {
  const {
    timeoutMs = 10000,
    retries = 1,
    retryDelayMs = 1000,
  } = options || {}

  let lastError: Error | null = null

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      })
      clearTimeout(timeoutId)
      return response
    } catch (error: unknown) {
      clearTimeout(timeoutId)
      lastError = error instanceof Error ? error : new Error(String(error))

      if (attempt < retries) {
        const delay = retryDelayMs * Math.pow(2, attempt)
        await new Promise((resolve) => setTimeout(resolve, delay))
      }
    }
  }

  throw lastError || new Error(`Failed to fetch ${url}`)
}

/**
 * Cache-through pattern: returns cached data if available,
 * otherwise executes the fetcher, caches the result, and returns it.
 */
export async function withCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = cache.get<T>(key)
  if (cached !== null) return cached

  const data = await fetcher()
  cache.set(key, data, ttlSeconds)
  return data
}
