import type { Agent } from "../config/schema";
import { displayMessage } from "../lib/privacy";
import { stateInfo, type StatusEvent, type StatusMap } from "../lib/status";
import { relativeTime } from "../lib/time";

export function activity(agents: Agent[], records: StatusMap) {
  return agents
    .flatMap((agent) =>
      (records[agent.id]?.events ?? []).map((event) => ({ agent, event })),
    )
    .sort((a, b) => b.event.updatedAt.localeCompare(a.event.updatedAt));
}

export type Activity = { agent: Agent; event: StatusEvent }[];

export function Ticker({
  entries,
  now,
  recording,
  compact = false,
}: {
  entries: Activity;
  now: number;
  recording: boolean;
  compact?: boolean;
}) {
  const items = entries.slice(0, compact ? 1 : 5);
  if (compact) {
    const first = items[0];
    return (
      <div className="ticker">
        <strong>
          <span className="live-dot" /> Latest activity
        </strong>
        {first ? (
          <p>
            <b>{first.agent.label}</b>{" "}
            <span>{displayMessage(first.event, recording)}</span>
          </p>
        ) : (
          <p>Waiting for the first update</p>
        )}
        {first && (
          <time dateTime={first.event.updatedAt}>
            {relativeTime(first.event.updatedAt, now)}
          </time>
        )}
      </div>
    );
  }
  return (
    <ol className="activity-list">
      {items.length ? (
        items.map(({ agent, event }, index) => {
          const state = stateInfo[event.state];
          return (
            <li key={`${agent.id}-${event.updatedAt}-${index}`}>
              <span
                className="activity-icon"
                style={{ color: state.color }}
                aria-label={state.label}
              >
                {state.icon}
              </span>
              <div>
                <strong>{agent.label}</strong>
                <p>{displayMessage(event, recording)}</p>
              </div>
              <time dateTime={event.updatedAt}>
                {relativeTime(event.updatedAt, now)}
              </time>
            </li>
          );
        })
      ) : (
        <li className="empty-activity">Waiting for the first update.</li>
      )}
    </ol>
  );
}
