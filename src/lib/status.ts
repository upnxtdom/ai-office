import { z } from "zod";
import {
  displayStateSchema,
  type Agent,
  type DisplayState,
} from "../config/schema.ts";

export const eventSchema = z.object({
  state: displayStateSchema,
  message: z.string().max(140),
  publicMessage: z.string().max(140).optional(),
  updatedAt: z.iso.datetime(),
});
export const recordSchema = eventSchema.extend({
  agent: z.string(),
  events: z.array(eventSchema).max(5),
});
export const responseSchema = z.object({
  records: z.array(recordSchema),
  storage: z.string().optional(),
});
export type StatusEvent = z.infer<typeof eventSchema>;
export type StatusRecord = z.infer<typeof recordSchema>;
export type StatusMap = Record<string, StatusRecord | undefined>;

export function displayState(
  agent: Agent,
  record?: StatusRecord,
  now = Date.now(),
): DisplayState {
  if (agent.archived) return "archived";
  if (
    record?.state === "working" &&
    now - Date.parse(record.updatedAt) >= 6 * 60 * 60 * 1000
  )
    return "stale";
  return record?.state ?? "idle";
}

export const stateInfo = {
  idle: { label: "Idle", icon: "○", color: "#a5afc0" },
  working: { label: "Working", icon: "◆", color: "#6de0b0" },
  done: { label: "Done", icon: "✓", color: "#87ccff" },
  blocked: { label: "Blocked", icon: "!", color: "#ff9097" },
  waiting: { label: "Waiting", icon: "✋︎", color: "#ffd28e" },
  archived: { label: "Archived", icon: "×", color: "#b7a8c3" },
  stale: { label: "Asleep", icon: "z", color: "#c1aff4" },
} satisfies Record<
  DisplayState,
  { label: string; icon: string; color: string }
>;
