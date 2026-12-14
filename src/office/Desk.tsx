import type { CSSProperties, MouseEvent } from "react";
import type { Agent, DisplayState } from "../config/schema";
import { stateInfo } from "../lib/status";
import { roomWidth } from "../pixel/rooms";

export function Desk({
  agent,
  state,
  x,
  y,
  height,
  owner,
  matched,
  muted,
  onOpen,
  onHover,
  onLeave,
}: {
  agent: Agent;
  state: DisplayState;
  x: number;
  y: number;
  height: number;
  owner: string;
  matched: boolean;
  muted: boolean;
  onOpen?: (event: MouseEvent<HTMLButtonElement>) => void;
  onHover?: (event: MouseEvent<HTMLButtonElement>) => void;
  onLeave?: () => void;
}) {
  const info = stateInfo[state];
  const signal = {
    working: "···",
    done: "✓",
    blocked: "!",
    waiting: `${agent.human ? "?" : owner + "?"}`,
    stale: "Z z",
  } as Partial<Record<DisplayState, string>>;
  return (
    <button
      type="button"
      className={`desk desk-${state}${matched ? " matched" : ""}${muted ? " muted" : ""}`}
      aria-label={`${agent.name}, ${info.label}`}
      aria-haspopup={onOpen ? "dialog" : undefined}
      disabled={muted}
      onClick={onOpen}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      style={
        {
          left: `${(x / roomWidth) * 100}%`,
          top: `${((y - 28) / height) * 100}%`,
          "--desk-height": `${(52 / height) * 100}%`,
          "--state": info.color,
        } as CSSProperties
      }
    >
      {signal[state] && (
        <span className="desk-signal" aria-hidden="true">
          {signal[state]}
        </span>
      )}
      <span className="desk-chip">
        <span className="desk-state" aria-hidden="true">
          {info.icon}
        </span>
        {agent.label}
      </span>
    </button>
  );
}
