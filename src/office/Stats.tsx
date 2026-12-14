import type { DisplayState } from "../config/schema";
import { stateInfo } from "../lib/status";
import { officeClock } from "../lib/time";
import type { Activity } from "./Ticker";

export function Stats({
  entries,
  states,
  now,
  timezone,
  detail = false,
}: {
  entries: Activity;
  states: DisplayState[];
  now: number;
  timezone: string;
  detail?: boolean;
}) {
  const today = officeClock(now, timezone).day;
  const todayEvents = entries.filter(
    ({ event }) =>
      officeClock(Date.parse(event.updatedAt), timezone).day === today,
  );
  const counts = [
    {
      label: "Working now",
      value: states.filter((state) => state === "working").length,
      color: stateInfo.working.color,
    },
    {
      label: "Done today",
      value: todayEvents.filter(({ event }) => event.state === "done").length,
      color: stateInfo.done.color,
    },
    {
      label: "Need attention",
      value: states.filter(
        (state) => state === "waiting" || state === "blocked",
      ).length,
      color: stateInfo.waiting.color,
    },
  ];
  return (
    <>
      <dl className="stats">
        {counts.map((count) => (
          <div key={count.label}>
            <dt>{count.label}</dt>
            <dd style={{ color: count.color }}>
              {String(count.value).padStart(2, "0")}
            </dd>
          </div>
        ))}
      </dl>
      {detail && (
        <p className="stats-note">
          Daily totals use the latest five retained updates per desk.
        </p>
      )}
    </>
  );
}
