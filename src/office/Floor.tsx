import { useMemo, type MouseEvent } from "react";
import type { Agent, DisplayState, OfficeConfig } from "../config/schema";
import type { FunEvent } from "../pixel/animate";
import { Room } from "./Room";

export function Floor({
  config,
  states,
  pulses,
  roomId,
  zoom = 1,
  day,
  speed,
  fun,
  match,
  filtering = false,
  onOpen,
  onHover,
  onLeave,
  onZoom,
}: {
  config: OfficeConfig;
  states: Record<string, DisplayState>;
  pulses: Record<string, number>;
  roomId?: string;
  zoom?: number;
  day: boolean;
  speed: number;
  fun?: FunEvent;
  match?: Set<string>;
  filtering?: boolean;
  onOpen?: (agent: Agent, event: MouseEvent<HTMLButtonElement>) => void;
  onHover?: (agent: Agent, event: MouseEvent<HTMLButtonElement>) => void;
  onLeave?: () => void;
  onZoom?: (roomId: string) => void;
}) {
  const groups = useMemo(
    () =>
      config.departments.map((room, index) => ({
        room,
        index,
        agents: config.agents.filter((agent) => agent.dept === room.id),
      })),
    [config],
  );
  const shown = roomId
    ? groups.filter(({ room }) => room.id === roomId)
    : groups;
  return (
    <div
      className={`floor${roomId ? " close-up" : ""}${zoom > 1 ? " zoomed" : ""}`}
      style={{ "--zoom": zoom } as React.CSSProperties}
    >
      {shown.map(({ room, index, agents }) => (
        <Room
          key={room.id}
          room={room}
          number={index + 1}
          agents={agents}
          states={agents.map((agent) => states[agent.id])}
          pulses={agents.map((agent) => pulses[agent.id] ?? -Infinity)}
          owner={config.office.owner}
          day={day}
          speed={speed}
          fun={fun}
          match={match}
          filtering={filtering}
          onOpen={onOpen}
          onHover={onHover}
          onLeave={onLeave}
          onZoom={onZoom && (() => onZoom(room.id))}
        />
      ))}
    </div>
  );
}
