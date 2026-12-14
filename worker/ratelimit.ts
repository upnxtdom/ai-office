import type { Update } from "./storage/types.ts";

export const minute = 60_000;
export type Windows = Record<string, number[]>;

export function rateKeys(tokenId: string, updates: Update[]) {
  return [
    { key: `token:${tokenId}`, count: updates.length, limit: 60 },
    ...updates.map(({ agent }) => ({
      key: `agent:${agent}`,
      count: 1,
      limit: 10,
    })),
  ];
}

export function reserve(
  windows: Windows,
  tokenId: string,
  updates: Update[],
  now = Date.now(),
) {
  const keys = rateKeys(tokenId, updates);
  const active: Windows = {};
  for (const [key, stamps] of Object.entries(windows)) {
    const kept = stamps.filter((stamp) => stamp > now - minute);
    if (kept.length) active[key] = kept;
  }
  let retryAfter = 0;
  for (const { key, count, limit } of keys) {
    const stamps = active[key] ?? [];
    const overflow = stamps.length + count - limit;
    if (overflow > 0)
      retryAfter = Math.max(
        retryAfter,
        Math.ceil((stamps[overflow - 1] + minute - now) / 1000),
      );
  }
  if (retryAfter) return { retryAfter, windows: active };
  for (const { key, count } of keys)
    active[key] = [...(active[key] ?? []), ...Array<number>(count).fill(now)];
  return { retryAfter, windows: active };
}

export function serialize() {
  let pending = Promise.resolve();
  return function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = pending.then(operation);
    pending = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  };
}
