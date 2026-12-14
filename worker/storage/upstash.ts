import { recordSchema } from "../../src/lib/status.ts";
import { minute, rateKeys } from "../ratelimit.ts";
import { recordKey, type Commit, type Storage } from "./types.ts";

const commitScript = `
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local entries = cjson.decode(ARGV[3])
local events = cjson.decode(ARGV[4])
local active = {}
local retry = 0
for i, entry in ipairs(entries) do
  local raw = redis.call('GET', KEYS[i])
  local kept = {}
  if raw then
    for _, stamp in ipairs(cjson.decode(raw)) do
      if stamp > now - window then table.insert(kept, stamp) end
    end
  end
  active[i] = kept
  local exceed = #kept + entry.count - entry.limit
  if exceed > 0 then retry = math.max(retry, math.ceil((kept[exceed] + window - now) / 1000)) end
end
if retry > 0 then return cjson.encode({ retryAfter = retry }) end

local records = {}
for i, item in ipairs(events) do
  local raw = redis.call('GET', KEYS[#entries + i])
  local previous = raw and cjson.decode(raw).events or {}
  local event = item.event
  local history = { event }
  for j = 1, math.min(#previous, 4) do table.insert(history, previous[j]) end
  records[i] = { agent = item.agent, state = event.state, message = event.message,
    publicMessage = event.publicMessage, updatedAt = event.updatedAt, events = history }
end
for i, entry in ipairs(entries) do
  for _ = 1, entry.count do table.insert(active[i], now) end
  redis.call('SET', KEYS[i], cjson.encode(active[i]), 'PX', window)
end
for i, record in ipairs(records) do
  redis.call('SET', KEYS[#entries + i], cjson.encode(record))
end
return cjson.encode({ records = records })
`;

export function upstashStorage(
  url: string,
  token: string,
  ids: string[],
): Storage & { commit: Commit } {
  const endpoint = new URL(url);
  if (
    endpoint.protocol !== "https:" &&
    !["127.0.0.1", "localhost"].includes(endpoint.hostname)
  ) {
    throw new Error("Upstash REST requires HTTPS.");
  }
  async function command<T>(...args: (string | number)[]): Promise<T> {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Upstash storage unavailable.");
    const payload: { result: T; error?: string } = await response.json();
    if (payload.error) throw new Error("Upstash command failed.");
    return payload.result;
  }
  return {
    async get(id) {
      const value = await command<string | null>("GET", recordKey(id));
      return value === null ? undefined : recordSchema.parse(JSON.parse(value));
    },
    async put(id, record) {
      await command("SET", recordKey(id), JSON.stringify(record));
    },
    async list() {
      if (!ids.length) return [];
      const values = await command<(string | null)[]>(
        "MGET",
        ...ids.map(recordKey),
      );
      return values.flatMap((value) =>
        value === null ? [] : [recordSchema.parse(JSON.parse(value))],
      );
    },
    async commit(tokenId, updates) {
      const entries = rateKeys(tokenId, updates);
      const keys = [
        ...entries.map((entry) => `office:rate:${entry.key}`),
        ...updates.map((update) => recordKey(update.agent)),
      ];
      const result = JSON.parse(
        await command<string>(
          "EVAL",
          commitScript,
          keys.length,
          ...keys,
          Date.now(),
          minute,
          JSON.stringify(entries),
          JSON.stringify(updates),
        ),
      );
      if (typeof result.retryAfter === "number")
        return { retryAfter: result.retryAfter };
      return { records: recordSchema.array().parse(result.records) };
    },
  };
}
