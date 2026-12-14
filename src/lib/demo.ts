import type { OfficeConfig, State } from "../config/schema";
import type { StatusMap } from "./status";

export const demoMessages: Record<State, string> = {
  idle: "Ready for the next assignment",
  working: "Working through the next milestone",
  done: "Finished a first pass",
  blocked: "Waiting for a dependency to clear",
  waiting: "Ready for a decision",
};
export const demoTimeline: [State, string][] = [
  ["working", "Sketching the next pass"],
  ["done", "Shipped the latest update"],
  ["blocked", "A dependency needs attention"],
  ["waiting", "Ready for a quick review"],
  ["working", "Back on the workbench"],
  ["done", "Wrapped up the next milestone"],
  ["idle", "Ready for the next assignment"],
];

export function seedDemo(config: OfficeConfig, now = Date.now()): StatusMap {
  return Object.fromEntries(
    config.agents.map((agent, i) => {
      const state = agent.demoState === "stale" ? "working" : agent.demoState;
      const message =
        state === "archived"
          ? agent.placeholder
            ? "Desk reserved"
            : "Desk retired"
          : demoMessages[state];
      const event = {
        state,
        message,
        publicMessage: message,
        updatedAt: new Date(
          now - (agent.demoState === "stale" ? 7 * 3600000 : i * 81000),
        ).toISOString(),
      };
      return [agent.id, { agent: agent.id, ...event, events: [event] }];
    }),
  );
}
