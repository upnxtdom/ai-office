import type { DisplayState } from "../config/schema";
import { stateInfo } from "../lib/status";
import type { FunEvent, FunName } from "../pixel/animate";
import { FunBar } from "./FunBar";
import { Stats } from "./Stats";
import { Ticker, type Activity } from "./Ticker";

export function Sidebar({
  states,
  entries,
  now,
  timezone,
  recording,
  fun,
  onFun,
}: {
  states: DisplayState[];
  entries: Activity;
  now: number;
  timezone: string;
  recording: boolean;
  fun?: FunEvent;
  onFun: (name: FunName) => void;
}) {
  return (
    <aside className="sidebar" aria-label="Office activity and controls">
      <section className="side-panel">
        <div className="panel-heading">
          <h2>Today at a glance</h2>
          <span aria-hidden="true">◫</span>
        </div>
        <Stats
          states={states}
          entries={entries}
          now={now}
          timezone={timezone}
        />
      </section>
      <section className="side-panel">
        <div className="panel-heading">
          <h2>Activity</h2>
          <span aria-hidden="true">↗</span>
        </div>
        <Ticker entries={entries} now={now} recording={recording} />
      </section>
      <section className="side-panel">
        <div className="panel-heading">
          <h2>Office break</h2>
          <span aria-hidden="true">✧</span>
        </div>
        <FunBar fun={fun} onFun={onFun} />
      </section>
      <div className="state-legend" aria-label="Desk state legend">
        {Object.entries(stateInfo).map(([state, info]) => (
          <span key={state}>
            <b style={{ color: info.color }}>{info.icon}</b>
            {info.label}
          </span>
        ))}
      </div>
    </aside>
  );
}
