import { useEffect, useRef, type ReactNode } from "react";
import type { Agent, DisplayState } from "../config/schema";
import { displayMessage } from "../lib/privacy";
import { stateInfo, type StatusRecord } from "../lib/status";
import { relativeTime } from "../lib/time";

export type DeskSelection = {
  agent: Agent;
  anchor: DOMRect;
  trigger: HTMLElement;
  pinned: boolean;
};

export function Card({
  selection,
  record,
  state,
  now,
  recording,
  close,
}: {
  selection: DeskSelection;
  record?: StatusRecord;
  state: DisplayState;
  now: number;
  recording: boolean;
  close: () => void;
}) {
  const { agent, anchor, pinned } = selection;
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!pinned || !element) return;
    element.showModal();
    return () => {
      element.close();
      selection.trigger.focus({ preventScroll: true });
    };
  }, [pinned, selection]);
  const left = Math.max(
    12,
    Math.min(anchor.left + anchor.width / 2 - 146, innerWidth - 306),
  );
  const above = anchor.bottom + 245 > innerHeight;
  const position = {
    left,
    ...(above
      ? { bottom: innerHeight - anchor.top + 8 }
      : { top: anchor.bottom + 8 }),
  };
  const info = stateInfo[state];
  const body: ReactNode = (
    <>
      <div className="card-head">
        <span
          className="agent-dot"
          style={{ background: agent.avatar.color }}
        />
        <div>
          <h2>{agent.name}</h2>
          <p>{agent.role}</p>
        </div>
        {pinned && (
          <button
            className="icon-button card-close"
            aria-label="Close desk"
            onClick={close}
          >
            ×
          </button>
        )}
      </div>
      <div className="card-state" style={{ color: info.color }}>
        {info.icon} {info.label}
        {record && <span>{relativeTime(record.updatedAt, now)}</span>}
      </div>
      <p className="card-message">
        {record
          ? displayMessage(record, recording)
          : agent.archived
            ? "Desk retired"
            : "No status update yet"}
      </p>
      {pinned && record && record.events.length > 1 && (
        <ul className="card-history">
          {record.events.slice(1).map((event, i) => (
            <li key={i}>
              <span>{displayMessage(event, recording)}</span>
              <time dateTime={event.updatedAt}>
                {relativeTime(event.updatedAt, now)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </>
  );
  return pinned ? (
    <dialog
      ref={dialog}
      aria-label={`${agent.name} desk`}
      className="desk-card pinned"
      style={position}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="card-body">{body}</div>
    </dialog>
  ) : (
    <aside role="tooltip" className="desk-card hover" style={position}>
      <div className="card-body">{body}</div>
    </aside>
  );
}
