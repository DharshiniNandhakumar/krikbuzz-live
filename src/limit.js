// Sliding window: allow(key) is false after `max` calls within `windowMs`.
export function rateLimiter(max, windowMs) {
  const seen = new Map();
  return (key, now = Date.now()) => {
    const recent = (seen.get(key) ?? []).filter((t) => now - t < windowMs);
    const ok = recent.length < max;
    if (ok) recent.push(now);
    seen.set(key, recent);
    return ok;
  };
}
