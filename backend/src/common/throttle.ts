import { HttpException, HttpStatus } from '@nestjs/common'

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

/** Lightweight in-memory rate limit (per-process). No external deps. */
export function assertRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  message = 'Too many attempts. Please wait and try again.',
) {
  const now = Date.now()
  let bucket = buckets.get(key)
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs }
    buckets.set(key, bucket)
  }
  bucket.count += 1
  if (bucket.count > limit) {
    throw new HttpException(message, HttpStatus.TOO_MANY_REQUESTS)
  }
}

/** Occasional cleanup so the map does not grow forever */
setInterval(() => {
  const now = Date.now()
  for (const [key, bucket] of buckets) {
    if (now >= bucket.resetAt) buckets.delete(key)
  }
}, 60_000).unref?.()
