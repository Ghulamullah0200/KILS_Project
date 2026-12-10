import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { prisma } from "./prisma";

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

const upstashUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

const redisClient =
  upstashUrl && upstashToken
    ? new Redis({
        url: upstashUrl,
        token: upstashToken,
      })
    : null;

const limiterCache = new Map<string, Ratelimit>();

function getUpstashLimiter(maxRequests: number, windowSeconds: number): Ratelimit | null {
  if (!redisClient) return null;
  const cacheKey = `${maxRequests}:${windowSeconds}`;
  let limiter = limiterCache.get(cacheKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: redisClient,
      limiter: Ratelimit.slidingWindow(maxRequests, `${windowSeconds} s`),
      analytics: false,
      prefix: "kils_rl",
    });
    limiterCache.set(cacheKey, limiter);
  }
  return limiter;
}

/**
 * Rate limits a key (e.g. `login:1.2.3.4`).
 * Uses Upstash Redis when configured, and falls back to PostgreSQL `RateLimitEntry`
 * so serverless and local environments both work cleanly without in-memory state.
 */
export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const upstashLimiter = getUpstashLimiter(maxRequests, windowSeconds);

  if (upstashLimiter) {
    try {
      const result = await upstashLimiter.limit(key);
      return {
        allowed: result.success,
        remaining: result.remaining,
        resetAt: new Date(result.reset),
      };
    } catch (err) {
      console.warn("[rate-limit] Upstash error, falling back to DB limiter:", err);
    }
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() - windowSeconds * 1000);

  // Probabilistic cleanup of expired entries (~10% of calls)
  if (Math.random() < 0.1) {
    await prisma.rateLimitEntry
      .deleteMany({
        where: { createdAt: { lt: windowStart } },
      })
      .catch(() => {});
  }

  const count = await prisma.rateLimitEntry.count({
    where: {
      key,
      createdAt: { gte: windowStart },
    },
  });

  if (count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: new Date(now.getTime() + windowSeconds * 1000),
    };
  }

  await prisma.rateLimitEntry.create({
    data: { key },
  });

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - count - 1),
    resetAt: new Date(now.getTime() + windowSeconds * 1000),
  };
}
