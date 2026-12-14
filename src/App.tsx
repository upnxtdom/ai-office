import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import {
  displayStateSchema,
  type Agent,
  type DisplayState,
  type OfficeConfig,
} from "./config/schema";
import { useStatus } from "./lib/useStatus";
import { displayState, stateInfo } from "./lib/status";
import { officeClock, openDuration } from "./lib/time";
import { Card, type DeskSelection } from "./office/Card";
import { Floor } from "./office/Floor";
import { PhoneLayout } from "./office/PhoneLayout";
import { OrgChart } from "./office/OrgChart";
import { Sidebar } from "./office/Sidebar";
import { TopBar, type View } from "./office/TopBar";
import { Ticker, activity } from "./office/Ticker";
import type { FunEvent, FunName } from "./pixel/animate";
import "./styles.css";

const query = () => new URLSearchParams(location.search);

function updateQuery(key: string, value?: string) {
  const url = new URL(location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  history.replaceState(null, "", url);
}

function chooseDay(value: string | null, hour: number) {
  if (value === "day" || value === "night") return value === "day";
  const fixed = value?.match(/^([01]?\d|2[0-3])(?::[0-5]\d)?$/);
  const effective = fixed ? Number(fixed[1]) : hour;
  return effective >= 7 && effective < 19;
}

export function App({ config }: { config: OfficeConfig }) {
  const [now, setNow] = useState(Date.now);
  const [view, setView] = useState<View>("Floor");
  const [selection, setSelection] = useState<DeskSelection>();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<DisplayState | "all">("all");
  const [zoom, setZoom] = useState(1);
  const [roomId, setRoomId] = useState(
    () =>
      config.departments.find((room) => room.id === query().get("room"))?.id,
  );
  const [light, setLight] = useState(() => query().get("time"));
  const [recording, setRecording] = useState(() => query().get("rec") === "1");
  const [fun, setFun] = useState<FunEvent>();
  const timer = useRef<number>(undefined);
  const speed = query().get("speed") === "2" ? 2 : 1;
  const demo = query().get("demo") === "1";
  const { records, pulses, source } = useStatus(config, demo, speed);
  const { timezone, name } = config.office;
  const clock = officeClock(now, timezone);
  const day = chooseDay(light, clock.hour);
  const states = useMemo(
    () =>
      Object.fromEntries(
        config.agents.map((agent) => [
          agent.id,
          displayState(agent, records[agent.id], now),
        ]),
      ),
    [config, records, now],
  );
  const entries = useMemo(
    () => activity(config.agents, records),
    [config, records],
  );
  const searchTerm = search.trim().toLowerCase();
  const filtering = Boolean(searchTerm || filter !== "all");
  const matches = new Set(
    config.agents
      .filter(
        (agent) =>
          (filter === "all" || states[agent.id] === filter) &&
          (!searchTerm ||
            [agent.name, agent.label, agent.id, agent.role].some((value) =>
              value.toLowerCase().includes(searchTerm),
            )),
      )
      .map((agent) => agent.id),
  );

  const toggleRec = useCallback(() => {
    setRecording((value) => {
      updateQuery("rec", value ? undefined : "1");
      return !value;
    });
  }, []);
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 15000);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelection(undefined);
      if (
        event.key.toLowerCase() === "r" &&
        !event.repeat &&
        !event.metaKey &&
        !event.ctrlKey &&
        !(
          event.target instanceof HTMLElement &&
          (event.target.matches("input,select,textarea") ||
            event.target.isContentEditable)
        )
      )
        toggleRec();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timer.current);
      window.removeEventListener("keydown", onKey);
    };
  }, [toggleRec]);

  useEffect(() => {
    const narrow = matchMedia("(max-width: 640px)");
    const onResize = () => {
      if (!narrow.matches)
        setView((current) => (current === "Org chart" ? current : "Floor"));
    };
    narrow.addEventListener("change", onResize);
    return () => narrow.removeEventListener("change", onResize);
  }, []);

  function playFun(name: FunName) {
    window.clearTimeout(timer.current);
    setFun({ name, start: performance.now() });
    timer.current = window.setTimeout(() => setFun(undefined), 4800 / speed);
  }
  function zoomRoom(id?: string) {
    setRoomId(id);
    updateQuery("room", id);
    setZoom(1);
    setSelection(undefined);
  }
  function selectDesk(
    agent: Agent,
    event: MouseEvent<HTMLButtonElement>,
    pinned: boolean,
  ) {
    const trigger = event.currentTarget;
    if (
      !pinned &&
      (matchMedia("(max-width: 640px)").matches ||
        !matchMedia("(hover: hover)").matches)
    )
      return;
    const next = {
      agent,
      anchor: trigger.getBoundingClientRect(),
      trigger,
      pinned,
    };
    setSelection((previous) => (previous?.pinned && !pinned ? previous : next));
  }
  function changeView(next: View) {
    setSelection(undefined);
    setView(next);
    window.scrollTo(0, 0);
  }

  return (
    <div className={`shell${recording ? " recording" : ""}`}>
      <TopBar
        name={name}
        view={view}
        onView={changeView}
        night={!day}
        onLight={() => {
          setLight(day ? "night" : "day");
          updateQuery("time", day ? "night" : "day");
        }}
        recording={recording}
        onRecording={toggleRec}
        done={Object.values(states).filter((state) => state === "done").length}
        total={config.agents.length}
        demo={demo}
        time={clock.time}
        source={source}
      />
      <main className="workspace">
        <div className="section-head">
          <div>
            <p className="section-kicker">
              <span className="live-dot" />
              {view === "Floor" ? "TEAM STATUS" : "AI OFFICE"}
            </p>
            <h1>
              {view === "Floor"
                ? (config.departments.find((room) => room.id === roomId)
                    ?.name ?? "Office floor")
                : view}
            </h1>
            <p className="section-meta">
              {config.departments.length} rooms <span>·</span>{" "}
              {config.agents.length} desks <span>·</span> Office open{" "}
              {openDuration(now, timezone)}
            </p>
          </div>
          {view === "Floor" && (
            <div className="floor-controls">
              <label className="search">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  placeholder="Find a desk"
                  aria-label="Find a desk"
                  value={search}
                  onChange={(event) => {
                    const value = event.target.value;
                    setSearch(value);
                    if (value.trim().toLowerCase() === "audit")
                      playFun("Audit");
                  }}
                />
              </label>
              <select
                className="control filter"
                aria-label="Filter by state"
                value={filter}
                onChange={(event) =>
                  setFilter(
                    event.target.value === "all"
                      ? "all"
                      : displayStateSchema.parse(event.target.value),
                  )
                }
              >
                <option value="all">All states</option>
                {Object.entries(stateInfo).map(([state, info]) => (
                  <option key={state} value={state}>
                    {info.label}
                  </option>
                ))}
              </select>
              <div className="zoom-controls" aria-label="Floor zoom">
                <button
                  aria-label="Zoom out"
                  disabled={zoom <= 1}
                  onClick={() => setZoom((value) => Math.max(1, value - 0.2))}
                >
                  −
                </button>
                <button aria-label="Fit floor" onClick={() => zoomRoom()}>
                  Fit
                </button>
                <button
                  aria-label="Zoom in"
                  disabled={zoom >= 1.59}
                  onClick={() => setZoom((value) => Math.min(1.6, value + 0.2))}
                >
                  +
                </button>
              </div>
            </div>
          )}
        </div>
        {view === "Floor" && (
          <div className="workspace-grid">
            <div className="floor-main">
              {filtering && (
                <p className="match-count" role="status">
                  {matches.size
                    ? `${matches.size} matching ${matches.size === 1 ? "desk" : "desks"}`
                    : "No desks match"}
                </p>
              )}
              <Floor
                config={config}
                states={states}
                pulses={pulses}
                day={day}
                speed={speed}
                roomId={roomId}
                zoom={zoom}
                fun={fun}
                filtering={filtering}
                match={matches}
                onZoom={zoomRoom}
                onOpen={(agent, event) => selectDesk(agent, event, true)}
                onHover={(agent, event) => selectDesk(agent, event, false)}
                onLeave={() =>
                  setSelection((previous) =>
                    previous?.pinned ? previous : undefined,
                  )
                }
              />
              <Ticker
                compact
                entries={entries}
                now={now}
                recording={recording}
              />
            </div>
            {!recording && (
              <Sidebar
                states={Object.values(states)}
                entries={entries}
                now={now}
                timezone={timezone}
                recording={recording}
                fun={fun}
                onFun={playFun}
              />
            )}
          </div>
        )}
        {view === "Org chart" && <OrgChart config={config} />}
        <PhoneLayout
          view={view}
          onView={changeView}
          states={Object.values(states)}
          entries={entries}
          now={now}
          timezone={timezone}
          recording={recording}
          fun={fun}
          onFun={(name) => {
            changeView("Floor");
            playFun(name);
          }}
        />
      </main>
      {fun && (
        <div className="fun-toast" role="status">
          {fun.name === "Audit"
            ? "🔎 The archive checked out."
            : fun.name === "Lights out"
              ? "☾ Quiet on the floor"
              : fun.name}
        </div>
      )}
      {selection && (
        <Card
          selection={selection}
          record={records[selection.agent.id]}
          state={states[selection.agent.id]}
          now={now}
          recording={recording}
          close={() => setSelection(undefined)}
        />
      )}
    </div>
  );
}
