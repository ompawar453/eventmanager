const windowStore = new Map<string, number[]>();

export function checkRateLimit(
  identifier: string,
  maxRequests = 25,
  windowMs = 10 * 60 * 1000
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const timestamps = windowStore.get(identifier) ?? [];
  const recent = timestamps.filter((t) => now - t < windowMs);

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    windowStore.set(identifier, recent);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  recent.push(now);
  windowStore.set(identifier, recent);

  // Periodic cleanup to keep memory bounded
  if (windowStore.size > 500) {
    for (const [key, list] of windowStore.entries()) {
      if (list.every((t) => now - t >= windowMs)) {
        windowStore.delete(key);
      }
    }
  }

  return {
    allowed: true,
    remaining: maxRequests - recent.length,
    retryAfterSeconds: 0,
  };
}
