import type { Agent, Department, DisplayState } from "../config/schema";
import { avatar, brush, monitor } from "./sprites";
import {
  palettes,
  positions,
  roomBackground,
  roomHeight,
  roomWidth,
} from "./rooms";

export const funNames = [
  "Stand-up",
  "Pizza",
  "Party",
  "Ship it",
  "Coffee run",
  "Lights out",
  "Audit",
] as const;
export type FunName = (typeof funNames)[number];
export type FunEvent = { name: FunName; start: number };
export type Scene = {
  states: DisplayState[];
  pulses: number[];
  day: boolean;
  fun?: FunEvent;
  speed: number;
};

type Painter = (now: number) => void;
const painters = new Set<Painter>();
let raf: number | undefined;

function tick(now: number) {
  if (!document.hidden) painters.forEach((paint) => paint(now));
  raf = painters.size ? requestAnimationFrame(tick) : undefined;
}

export function subscribe(paint: Painter) {
  painters.add(paint);
  if (raf === undefined) raf = requestAnimationFrame(tick);
  return () => {
    painters.delete(paint);
    if (!painters.size && raf !== undefined) {
      cancelAnimationFrame(raf);
      raf = undefined;
    }
  };
}

function confetti(
  p: ReturnType<typeof brush>,
  x: number,
  y: number,
  elapsed: number,
) {
  if (elapsed < 0 || elapsed >= 1050) return;
  const life = elapsed / 1050;
  const colors = ["#f8cb82", "#85e8c1", "#dc9dff", "#f59aa8", "#88cdfa"];
  for (let i = 0; i < 14; i++) {
    const spread = ((i * 13) % 29) - 14;
    p.rect(
      colors[i % colors.length],
      x + spread * (1 + life),
      y - (i % 5) * 3 - 26 * life + 38 * life * life,
      2,
      2,
    );
  }
}

export function makePainter(
  canvas: HTMLCanvasElement,
  room: Department,
  agents: Agent[],
  scene: () => Scene,
) {
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const backdrop = document.createElement("canvas");
  backdrop.width = roomWidth;
  backdrop.height = roomHeight(agents.length);
  const backdropCtx = backdrop.getContext("2d")!;
  const layout = positions(agents.length);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const [, , , rug, accent, desk] = palettes[room.theme];
  let previousDay: boolean | undefined;
  let previousScene: Scene | undefined;
  let previousPose = -1;
  let wasMoving = false;

  return (now: number) => {
    const current = scene();
    const { states, pulses, day, fun, speed } = current;
    const frame = reduced.matches ? 1 : Math.floor((now * speed) / 140);
    const moving =
      !reduced.matches &&
      (fun?.name === "Party" ||
        fun?.name === "Ship it" ||
        states.some(
          (state, index) =>
            state === "done" && (now - pulses[index]) * speed < 1050,
        ));
    if (
      current === previousScene &&
      frame === previousPose &&
      !moving &&
      !wasMoving
    )
      return;
    previousScene = current;
    previousPose = frame;
    wasMoving = moving;
    if (previousDay !== day) {
      roomBackground(backdropCtx, room, agents, day);
      previousDay = day;
    }
    ctx.drawImage(backdrop, 0, 0);
    const p = brush(ctx);
    const funTime = fun ? (now - fun.start) * speed : Infinity;
    const lights = fun?.name === "Lights out";
    agents.forEach((agent, index) => {
      const { x, y } = layout[index];
      const state = states[index];
      const elapsed = (now - pulses[index]) * speed;
      const doneHop =
        state === "done" && elapsed >= 0 && elapsed < 520
          ? Math.sin((elapsed / 520) * Math.PI) * 10
          : 0;
      const partyHop =
        fun?.name === "Party"
          ? Math.abs(Math.sin(funTime / 135 + index)) * 8
          : 0;
      const standHop = fun?.name === "Stand-up" ? 12 : 0;
      const active = state !== "archived" && state !== "stale";
      p.rect("#17192555", x - 30, y + 18, 60, 5);
      p.rect("#302a39", x - 27, y - 1, 54, 15);
      p.rect(desk, x - 29, y - 5, 58, 10);
      p.rect("#ffffff30", x - 28, y - 5, 56, 1);
      p.rect("#221f30", x - 29, y + 5, 58, 3);
      p.rect(rug, x - 26, y + 8, 5, 11);
      p.rect(rug, x + 21, y + 8, 5, 11);
      monitor(
        p,
        x - 22,
        y - 25,
        state === "blocked" ? "#f98292" : accent,
        active && !lights,
        room.theme === "trading",
      );
      p.rect("#d5c8c1", x - 20, y - 2, 12, 2);
      p.rect("#d3b48c", x + 17, y - 5, 5, 4);
      const hop =
        reduced.matches || !active ? 0 : doneHop + partyHop + standHop;
      avatar(p, agent, state, x + 4, y + 1, frame, hop, lights && !agent.human);
      if (state === "working" && !lights) {
        p.rect(frame % 2 ? "#b5f5cf" : accent, x - 21, y - 24, 2, 2);
        p.rect("#a8edd1", x - 15 + (frame % 6), y + 2, 2, 1);
      }
      if (state === "blocked" && !lights) {
        p.rect(frame % 4 < 2 ? "#ff8a98" : "#d65372", x - 29, y - 5, 58, 2);
      }
      if (state === "done" && !reduced.matches)
        confetti(p, x + 4, y - 20, elapsed);
      if (fun?.name === "Ship it" && !reduced.matches)
        confetti(p, x, y - 20, funTime - (index % 3) * 125);
      if (fun?.name === "Party" && !reduced.matches)
        confetti(p, x, y - 20, (funTime + index * 130) % 900);
      if (fun?.name === "Pizza") {
        p.rect("#e5bb7c", x + 17, y - 2, 10, 8);
        p.poly("#fbcc71", [
          [x + 18, y - 1],
          [x + 25, y - 1],
          [x + 21, y + 5],
        ]);
        p.rect("#d45d65", x + 21, y, 2, 2);
      }
      if (fun?.name === "Coffee run") {
        p.rect("#e9cdb6", x + 19, y - 8, 7, 7);
        p.rect("#ab7680", x + 19, y - 7, 7, 2);
        p.rect("#e9cdb6", x + 26, y - 6, 2, 3);
        p.rect("#e6d0c5", x + 22 + (frame % 2), y - 13, 1, 3);
      }
    });
    if (lights) p.rect("#10102780", 0, 0, backdrop.width, backdrop.height);
  };
}
