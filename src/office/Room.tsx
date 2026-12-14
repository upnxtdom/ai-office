import {
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type MouseEvent,
} from "react";
import type { Agent, Department, DisplayState } from "../config/schema";
import {
  makePainter,
  subscribe,
  type FunEvent,
  type Scene,
} from "../pixel/animate";
import { palettes, positions, roomHeight, roomWidth } from "../pixel/rooms";
import { Desk } from "./Desk";

type DeskHandler = (agent: Agent, event: MouseEvent<HTMLButtonElement>) => void;

export function Room({
  room,
  number,
  agents,
  states,
  pulses,
  day,
  speed,
  owner,
  fun,
  match,
  filtering,
  onOpen,
  onHover,
  onLeave,
  onZoom,
}: {
  room: Department;
  number: number;
  agents: Agent[];
  states: DisplayState[];
  pulses: number[];
  day: boolean;
  speed: number;
  owner: string;
  fun?: FunEvent;
  match?: Set<string>;
  filtering: boolean;
  onOpen?: DeskHandler;
  onHover?: DeskHandler;
  onLeave?: () => void;
  onZoom?: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene>({ states, pulses, day, speed, fun });
  const height = roomHeight(agents.length);
  const positionsForDesks = useMemo(
    () => positions(agents.length),
    [agents.length],
  );
  useEffect(() => {
    scene.current = { states, pulses, day, speed, fun };
  }, [states, pulses, day, speed, fun]);
  useEffect(() => {
    const element = canvas.current!;
    const paint = makePainter(element, room, agents, () => scene.current);
    paint(performance.now());
    let unsubscribe = subscribe(paint);
    const observer = new IntersectionObserver(([entry]) => {
      unsubscribe();
      unsubscribe = entry.isIntersecting ? subscribe(paint) : () => undefined;
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, [room, agents]);

  const priority = states.includes("blocked")
    ? "blocked"
    : states.includes("waiting")
      ? "waiting"
      : states.includes("working")
        ? "working"
        : states.includes("done")
          ? "done"
          : states.includes("idle")
            ? "idle"
            : states.includes("stale")
              ? "stale"
              : agents.length
                ? "archived"
                : "idle";
  const badge = {
    blocked: "Blocked",
    waiting: `Needs ${owner}`,
    working: "Active",
    done: "Done",
    idle: "Idle",
    stale: "Asleep",
    archived: "Archived",
  }[priority];
  const props = [...room.props, ...agents.flatMap((agent) => agent.props)];
  return (
    <section
      id={room.id}
      className="room"
      style={{ "--room-accent": palettes[room.theme][4] } as CSSProperties}
    >
      <header className="room-heading">
        <span className="room-number">{String(number).padStart(2, "0")}</span>
        <h2>{room.name}</h2>
        <span className={`room-badge ${priority}`}>{badge}</span>
        {onZoom && (
          <button
            className="room-zoom icon-button"
            onClick={onZoom}
            aria-label={`Zoom into ${room.name}`}
          >
            ⤢
          </button>
        )}
      </header>
      <div
        className="room-scene"
        style={{ aspectRatio: `${roomWidth}/${height}` }}
      >
        <canvas
          width={roomWidth}
          height={height}
          ref={canvas}
          aria-hidden="true"
        />
        {agents.map((agent, i) => (
          <Desk
            key={agent.id}
            agent={agent}
            state={states[i]}
            {...positionsForDesks[i]}
            height={height}
            owner={owner}
            matched={filtering && !!match?.has(agent.id)}
            muted={filtering && !match?.has(agent.id)}
            onOpen={onOpen && ((event) => onOpen(agent, event))}
            onHover={onHover && ((event) => onHover(agent, event))}
            onLeave={onLeave}
          />
        ))}
      </div>
      <footer className="room-footer">
        <span>
          {agents.length} {agents.length === 1 ? "desk" : "desks"}
        </span>
        {props.length > 0 && (
          <span title={props.map((prop) => prop.label).join(", ")}>
            {props.map((prop) => prop.label).join(" · ")}
          </span>
        )}
        <span className="room-detail-dot" aria-hidden="true" />
      </footer>
    </section>
  );
}
