import { recordSchema, type StatusRecord } from "../../src/lib/status.ts";
import { recordKey, type Storage } from "./types.ts";

export type KVBinding = {
  get(key: string, type: "json"): Promise<unknown>;
  get(keys: string[], type: "json"): Promise<Map<string, unknown>>;
  put(key: string, value: string): Promise<void>;
};

export function kvStorage(kv: KVBinding, ids: string[]): Storage {
  return {
    async get(id) {
      const value = await kv.get(recordKey(id), "json");
      return value === null ? undefined : recordSchema.parse(value);
    },
    put(id, record) {
      return kv.put(recordKey(id), JSON.stringify(record));
    },
    async list() {
      const result: StatusRecord[] = [];
      if (!ids.length) return result;
      const records = await kv.get(ids.map(recordKey), "json");
      for (const value of records.values()) {
        if (value !== null) result.push(recordSchema.parse(value));
      }
      return result;
    },
  };
}
