import type { StatusEvent, StatusRecord } from "../../src/lib/status.ts";

export interface Storage {
  get(id: string): Promise<StatusRecord | undefined>;
  put(id: string, record: StatusRecord): Promise<void>;
  list(): Promise<StatusRecord[]>;
}

export type Update = { agent: string; event: StatusEvent };
export type CommitResult = { records: StatusRecord[] } | { retryAfter: number };
export type Commit = (
  tokenId: string,
  updates: Update[],
) => Promise<CommitResult>;

export const recordKey = (id: string) => `office:desk:${id}`;
export const mergeEvent = (
  { agent, event }: Update,
  prior?: StatusRecord,
): StatusRecord => ({
  agent,
  ...event,
  events: [event, ...(prior?.events ?? [])].slice(0, 5),
});
