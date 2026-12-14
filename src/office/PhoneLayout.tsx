import type { DisplayState } from "../config/schema";
import type { FunEvent, FunName } from "../pixel/animate";
import { FunBar } from "./FunBar";
import { Stats } from "./Stats";
import { Ticker, type Activity } from "./Ticker";
import type { View } from "./TopBar";

const tabs = [
  ["Floor", "▦"],
  ["Activity", "↗"],
  ["Stats", "▥"],
  ["Fun", "✦"],
] as const;

export function PhoneLayout({
  view,
  onView,
  states,
  entries,
  now,
  timezone,
  recording,
  fun,
  onFun,
}: {
  view: View;
  onView: (view: View) => void;
  states: DisplayState[];
  entries: Activity;
  now: number;
  timezone: string;
  recording: boolean;
  fun?: FunEvent;
  onFun: (name: FunName) => void;
}) {
  return (
    <>
      {view === "Activity" && (
        <section className="phone-panel side-panel">
          <Ticker entries={entries} now={now} recording={recording} />
        </section>
      )}
      {view === "Stats" && (
        <section className="phone-panel side-panel">
          <Stats
            states={states}
            entries={entries}
            now={now}
            timezone={timezone}
            detail
          />
        </section>
      )}
      {view === "Fun" && (
        <section className="phone-panel side-panel">
          <FunBar fun={fun} onFun={onFun} />
        </section>
      )}
      <nav className="phone-tabs" aria-label="Phone workspace views">
        {tabs.map(([tab, icon]) => (
          <button
            key={tab}
            aria-current={view === tab ? "page" : undefined}
            onClick={() => onView(tab)}
          >
            <span aria-hidden="true">{icon}</span>
            {tab}
          </button>
        ))}
      </nav>
    </>
  );
}
