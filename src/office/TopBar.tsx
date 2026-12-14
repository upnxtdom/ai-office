export type View = "Floor" | "Org chart" | "Activity" | "Stats" | "Fun";

export function TopBar({
  name,
  view,
  onView,
  night,
  onLight,
  recording,
  onRecording,
  done,
  total,
  demo,
  time,
  source,
}: {
  name: string;
  view: View;
  onView: (view: View) => void;
  night: boolean;
  onLight: () => void;
  recording: boolean;
  onRecording: () => void;
  done: number;
  total: number;
  demo: boolean;
  time: string;
  source: string;
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-icon" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <div>
          <strong>{name}</strong>
          <small>AI TEAM WORKSPACE</small>
        </div>
      </div>
      <nav className="view-tabs" aria-label="Workspace views">
        {(["Floor", "Org chart"] as const).map((item) => (
          <button
            key={item}
            aria-current={view === item ? "page" : undefined}
            onClick={() => onView(item)}
          >
            {item}
          </button>
        ))}
      </nav>
      <div className="top-actions">
        <span className="source-badge">
          <span className="live-dot" />
          {demo ? "Demo" : source}
        </span>
        <button
          aria-label={night ? "Switch to daylight" : "Switch to night"}
          className="control light-button"
          onClick={onLight}
        >
          <span aria-hidden="true">{night ? "☾" : "☀"}</span>{" "}
          <span>{time}</span>
        </button>
        <button
          className="control rec-button"
          aria-label="Recording mode"
          aria-pressed={recording}
          onClick={onRecording}
        >
          <span aria-hidden="true">●</span>
          <span>{recording ? "Recording" : "Record mode"}</span>
        </button>
      </div>
      <div
        className="progress-ring"
        role="img"
        aria-label={`${done} of ${total} desks done`}
        style={
          {
            "--progress": `${(done / Math.max(1, total)) * 100}%`,
          } as React.CSSProperties
        }
      >
        <span>
          {done}/{total}
        </span>
      </div>
    </header>
  );
}
