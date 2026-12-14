import type { Agent, DisplayState } from "../config/schema";

export type Brush = ReturnType<typeof brush>;

export function brush(ctx: CanvasRenderingContext2D) {
  return {
    rect(color: string, x: number, y: number, w: number, h: number) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    },
    poly(color: string, points: number[][]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      points.forEach(([x, y], index) =>
        index ? ctx.lineTo(x, y) : ctx.moveTo(x, y),
      );
      ctx.closePath();
      ctx.fill();
    },
  };
}

export function monitor(
  p: Brush,
  x: number,
  y: number,
  accent: string,
  active = true,
  chart = false,
) {
  p.rect("#151822", x, y, 26, 17);
  p.rect("#424959", x + 1, y + 1, 24, 14);
  p.rect(active ? "#162c38" : "#202631", x + 3, y + 3, 20, 10);
  if (active) {
    if (chart) {
      for (let i = 0; i < 5; i++) {
        const height = [3, 5, 4, 7, 8][i];
        p.rect(
          i === 2 ? "#f18a85" : accent,
          x + 5 + i * 3,
          y + 12 - height,
          2,
          height,
        );
      }
    } else {
      p.rect(accent, x + 5, y + 5, 11, 1);
      p.rect(accent, x + 5, y + 7, 6, 1);
      p.rect("#515e71", x + 5, y + 10, 14, 1);
    }
  }
  p.rect("#54546c", x + 11, y + 17, 4, 3);
  p.rect("#252735", x + 8, y + 20, 10, 2);
}

export function plant(p: Brush, x: number, y: number, color: string) {
  p.rect("#24202e", x - 5, y + 2, 14, 3);
  p.rect("#a56959", x - 4, y - 5, 11, 8);
  p.rect("#e09676", x - 5, y - 6, 13, 2);
  p.rect("#3b8d69", x, y - 19, 2, 13);
  p.rect(color, x - 6, y - 16, 6, 4);
  p.rect("#246653", x - 4, y - 12, 4, 4);
  p.rect(color, x + 2, y - 14, 6, 4);
  p.rect("#70bb89", x - 1, y - 21, 5, 5);
}

export function cobweb(p: Brush, x: number, y: number) {
  for (let i = 0; i < 13; i++) {
    p.rect("#9993ac", x + i, y + i, 1, 1);
    p.rect("#817b96", x + i, y + Math.floor(i / 2), 1, 1);
    p.rect("#817b96", x + Math.floor(i / 2), y + i, 1, 1);
  }
  p.poly("#a19bb1", [
    [x + 11, y + 1],
    [x + 12, y + 1],
    [x + 1, y + 12],
    [x + 1, y + 11],
  ]);
  p.poly("#868096", [
    [x + 7, y],
    [x + 8, y],
    [x, y + 8],
    [x, y + 7],
  ]);
}

export function avatar(
  p: Brush,
  agent: Agent,
  state: DisplayState,
  x: number,
  y: number,
  frame: number,
  hop: number,
  sleeping: boolean,
) {
  const { color, accessory, skin = "#d89f7e" } = agent.avatar;
  const sleep = sleeping || state === "stale";
  const f = y - hop + (sleep ? 2 : 0);
  const outline = "#181923";
  p.rect("#221e32", x - 12, y + 16, 24, 3);
  p.rect(outline, x - 10, y + 7, 20, 12);
  p.rect("#444559", x - 8, y + 8, 16, 9);
  if (state === "archived") {
    cobweb(p, x - 9, f - 8);
    p.rect("#d5b981", x + 2, f + 4, 8, 7);
    p.rect("#976b57", x + 3, f + 6, 5, 1);
    return;
  }
  p.rect(outline, x - 10, f + 3, 20, 13);
  p.rect(color, x - 8, f + 5, 16, 10);
  p.rect("#ffffff35", x - 6, f + 5, 12, 2);
  p.rect(outline, x - 10, f - 10, 20, 15);
  p.rect(agent.human ? skin : color, x - 8, f - 9, 16, 13);
  if (agent.human) {
    p.rect("#594256", x - 9, f - 11, 18, 4);
    p.rect("#6d4c52", x - 8, f - 7, 3, 5);
  } else {
    p.rect("#ececf633", x - 7, f - 8, 13, 2);
    p.rect("#192434", x - 6, f - 5, 12, 7);
  }
  const eye = agent.human ? "#352938" : "#e8fbf7";
  if (sleep) {
    p.rect("#4c365b", x - 7, f - 5, 14, 6);
    p.rect("#ad91d5", x - 5, f - 3, 10, 1);
  } else {
    const blink = frame % 31 === 0;
    p.rect(eye, x - 4, f - 3, 2, blink ? 1 : 3);
    p.rect(eye, x + 2, f - 3, 2, blink ? 1 : 3);
  }
  if (!sleep && accessory === "glasses") {
    p.rect("#40384f", x - 7, f - 5, 14, 1);
    p.rect("#40384f", x - 7, f - 5, 1, 6);
    p.rect("#40384f", x + 6, f - 5, 1, 6);
  }
  if (accessory === "antenna") {
    p.rect(outline, x - 1, f - 15, 2, 5);
    p.rect("#fbde9c", x - 2, f - 16, 4, 3);
  }
  if (accessory === "cap") {
    p.rect("#423754", x - 9, f - 12, 16, 4);
    p.rect("#f2ca83", x - 9, f - 9, 21, 2);
  }
  if (accessory === "headphones") {
    p.rect("#504065", x - 10, f - 7, 3, 8);
    p.rect("#504065", x + 7, f - 7, 3, 8);
  }
  if (accessory === "bow") {
    p.rect("#f08eaa", x - 6, f - 12, 9, 4);
    p.rect("#aa5e83", x - 3, f - 12, 2, 4);
  }
  const motion = state === "working" && !sleep ? frame % 2 : 0;
  p.rect(color, x - 12, f + 7 + motion, 4, 4);
  p.rect(
    color,
    x + 8,
    state === "waiting" && !sleep
      ? f - 3 - (frame % 4 < 2 ? 1 : 0)
      : f + 7 - motion,
    4,
    state === "waiting" && !sleep ? 12 : 4,
  );
}
