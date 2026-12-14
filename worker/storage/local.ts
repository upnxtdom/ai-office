import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { recordSchema, type StatusRecord } from "../../src/lib/status.ts";
import { reserve, serialize, type Windows } from "../ratelimit.ts";
import { mergeEvent, type Commit, type Storage } from "./types.ts";

export function localStorage(
  file = ".data/status.json",
): Storage & { commit: Commit } {
  const enqueue = serialize();
  let windows: Windows = {};
  async function read() {
    try {
      const data: unknown = JSON.parse(await readFile(file, "utf8"));
      return new Map(
        recordSchema
          .array()
          .parse(data)
          .map((record) => [record.agent, record]),
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT")
        return new Map<string, StatusRecord>();
      throw error;
    }
  }
  async function save(records: Map<string, StatusRecord>) {
    await mkdir(dirname(file), { recursive: true, mode: 0o700 });
    const temp = `${file}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify([...records.values()]), {
      mode: 0o600,
    });
    await rename(temp, file);
  }
  return {
    async get(id) {
      return (await read()).get(id);
    },
    put(id, record) {
      return enqueue(async () => {
        const records = await read();
        records.set(id, record);
        await save(records);
      });
    },
    async list() {
      return [...(await read()).values()];
    },
    commit(token, updates) {
      return enqueue(async () => {
        const reservation = reserve(windows, token, updates);
        if (reservation.retryAfter)
          return { retryAfter: reservation.retryAfter };
        const saved = await read();
        const records = updates.map((update) =>
          mergeEvent(update, saved.get(update.agent)),
        );
        records.forEach((record) => saved.set(record.agent, record));
        await save(saved);
        windows = reservation.windows;
        return { records };
      });
    },
  };
}
