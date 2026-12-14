import { responseSchema } from "../../src/lib/status.ts";
import type { Storage } from "./types.ts";

export const staticWriteMessage =
  "Static mode is read-only. Edit public/status.json or enable a writable storage adapter.";

export function staticStorage(load: () => Promise<unknown>): Storage {
  const records = async () => responseSchema.parse(await load()).records;
  return {
    async get(id) {
      return (await records()).find((record) => record.agent === id);
    },
    async put() {
      throw new Error(staticWriteMessage);
    },
    list: records,
  };
}
