import type { Agent, Department } from "../config/schema";
import { brush, cobweb, monitor, plant, type Brush } from "./sprites";

export const palettes = {
  penthouse: ["#5b424f", "#704d54", "#6a4a50", "#c78062", "#f2b66f", "#b47964"],
  workshop: ["#425258", "#4c6368", "#43575b", "#719b98", "#8bd4bd", "#799393"],
  lounge: ["#55445e", "#644b69", "#584a67", "#9a71a8", "#d5a8ec", "#99728c"],
  studio: ["#60434d", "#734756", "#684756", "#b36385", "#f3a2bc", "#a06a7f"],
  lab: ["#3d5452", "#466564", "#416058", "#68a891", "#97e6c0", "#809c91"],
  office: ["#585149", "#6e5d4e", "#5b5148", "#ac8b5e", "#f2cd85", "#a58667"],
  trading: ["#3c4c65", "#445675", "#3f4c69", "#648abc", "#8bc7fb", "#647d9f"],
  closet: ["#4b4353", "#5b4c61", "#51495d", "#89778d", "#c3a6cd", "#827385"],
} as const;

export const roomWidth = 224;
export const roomHeight = (count: number) => (count > 3 ? 200 : 144);

export function positions(count: number) {
  const rows =
    count > 3 ? [Math.ceil(count / 2), Math.floor(count / 2)] : [count];
  return rows.flatMap((size, row) =>
    Array.from({ length: size }, (_, i) => ({
      x: size === 1 ? 112 : size === 2 ? 65 + i * 94 : 43 + i * 69,
      y: 97 + row * 56,
    })),
  );
}

function window(
  p: Brush,
  x: number,
  y: number,
  day: boolean,
  accent: string,
  width = 60,
) {
  p.rect("#222334", x - 2, y - 2, width + 4, 34);
  p.rect(day ? "#b6a4af" : "#292943", x, y, width, 29);
  p.rect(day ? "#d8a99c" : "#383354", x, y + 10, width, 19);
  p.rect(day ? "#fad2a3" : "#ead5bd", x + width - 16, y + 4, 5, 5);
  for (let i = 0; i < width - 2; i += 7) {
    const h = [11, 16, 9, 14, 19, 7, 13, 10][(i / 7) % 8];
    p.rect(day ? "#82778e" : "#25263b", x + i, y + 29 - h, 6, h);
    p.rect(day ? "#b2979c" : "#737090", x + i + 2, y + 32 - h, 1, 2);
    if (i % 3 === 0) p.rect(accent, x + i + 3, y + 25, 1, 1);
  }
  p.rect("#2b2739", x + Math.floor(width / 2), y, 2, 29);
  p.rect("#6a5b71", x - 3, y + 29, width + 6, 2);
  p.rect("#2a2635", x - 3, y + 31, width + 6, 3);
}

function shelf(p: Brush, x: number, y: number, accent: string, wide = 32) {
  p.rect("#302a3a", x, y, wide, 33);
  p.rect("#4f3e47", x + 2, y + 2, wide - 4, 28);
  for (let i = 0; i < 2; i++) {
    const top = y + 3 + i * 14;
    p.rect("#292738", x + 3, top, wide - 6, 10);
    for (let j = 4; j < wide - 5; j += 5) {
      p.rect(j % 3 ? accent : "#a87f76", x + j, top + (j % 3), 3, 9 - (j % 3));
    }
    p.rect("#a37569", x, top + 10, wide, 2);
  }
}

function box(p: Brush, x: number, y: number, w: number, h: number) {
  p.rect("#292537", x, y + 1, w + 2, h);
  p.rect("#9b765f", x, y, w, h);
  p.rect("#bb9475", x, y, w, 3);
  p.rect("#d0ad83", x + Math.floor(w / 2) - 2, y, 4, 6);
  p.rect("#604d4c", x + w - 6, y + h - 4, 4, 2);
}

function lamp(p: Brush, x: number, y: number, on: boolean) {
  p.rect("#2a2735", x + 7, y + 4, 2, 30);
  p.rect("#2a2735", x + 3, y + 33, 11, 2);
  p.poly(on ? "#f4bd79" : "#9b7890", [
    [x + 3, y],
    [x + 13, y],
    [x + 17, y + 9],
    [x, y + 9],
  ]);
  p.rect(on ? "#ffe5a2" : "#785e76", x, y + 9, 17, 2);
  if (on)
    p.poly("#ffd99722", [
      [x + 1, y + 11],
      [x + 16, y + 11],
      [x + 25, y + 34],
      [x - 8, y + 34],
    ]);
}

function board(p: Brush, x: number, y: number, accent: string) {
  p.rect("#262638", x - 2, y - 2, 53, 28);
  p.rect("#cbc4b1", x, y, 49, 24);
  p.rect("#e5d9bd", x + 2, y + 2, 45, 19);
  p.rect("#75667f", x + 6, y + 5, 15, 2);
  p.rect("#9b8590", x + 6, y + 10, 11, 1);
  p.rect("#9b8590", x + 6, y + 14, 16, 1);
  p.rect(accent, x + 30, y + 5, 8, 13);
  p.rect("#b37a66", x + 35, y + 10, 8, 8);
  p.rect("#705e68", x + 16, y + 23, 15, 1);
}

export function roomBackground(
  ctx: CanvasRenderingContext2D,
  room: Department,
  agents: Agent[],
  day: boolean,
) {
  const p = brush(ctx);
  const [wall, brick, floor, rug, accent] = palettes[room.theme];
  const h = roomHeight(agents.length);
  p.rect("#262534", 0, 0, roomWidth, h);
  p.rect(wall, 0, 1, roomWidth, 58);
  for (let y = 1; y < 58; y += 7) {
    for (let x = y % 2 ? -2 : -13; x < 224; x += 22) {
      p.rect((x * y) % 5 ? brick : wall, x, y, 21, 6);
      p.rect("#ffffff09", x, y, 21, 1);
    }
  }
  p.rect("#252332", 0, 59, 224, h - 59);
  p.poly(floor, [
    [7, 58],
    [217, 58],
    [224, 74],
    [224, h - 4],
    [0, h - 4],
    [0, 74],
  ]);
  for (let y = 60; y < h - 4; y += 9) {
    p.rect("#201f302b", 0, y, 224, 1);
    for (let x = y % 2 ? -4 : 11; x < 224; x += 33)
      p.rect("#201f3038", x, y, 1, 9);
  }
  p.rect("#211f2e", 0, 56, 224, 4);
  p.rect("#b791882e", 0, 56, 224, 1);
  p.rect("#00000025", 0, 60, 224, 5);
  p.poly("#261f323e", [
    [23, 73],
    [201, 73],
    [218, h - 15],
    [6, h - 15],
  ]);
  p.poly(rug + "65", [
    [27, 75],
    [197, 75],
    [212, h - 19],
    [12, h - 19],
  ]);
  p.poly("#23223138", [
    [32, 79],
    [192, 79],
    [205, h - 23],
    [19, h - 23],
  ]);
  p.rect(accent + "42", 35, 77, 154, 1);
  p.rect(accent + "48", 21, h - 23, 182, 1);
  if (room.theme === "closet") {
    shelf(p, 37, 20, "#877388", 56);
    shelf(p, 99, 16, "#8e7983", 43);
    box(p, 158, 44, 22, 18);
    box(p, 180, 50, 24, 17);
    box(p, 166, 34, 13, 10);
    cobweb(p, 10, 10);
    cobweb(p, 145, 12);
    cobweb(p, 197, 17);
    box(p, 11, h - 32, 12, 12);
  } else {
    window(
      p,
      room.theme === "penthouse" ? 24 : 83,
      13,
      day,
      accent,
      room.theme === "penthouse" ? 70 : 58,
    );
    if (room.theme === "penthouse") {
      board(p, 135, 17, accent);
      plant(p, 106, 62, "#6aae7a");
      lamp(p, 199, 34, !day);
    }
    if (room.theme === "workshop") {
      shelf(p, 25, 21, accent);
      board(p, 161, 20, accent);
      box(p, 29, 58, 20, 11);
      plant(p, 199, 70, "#63a68e");
    }
    if (room.theme === "lounge") {
      lamp(p, 22, 39, !day);
      shelf(p, 163, 21, accent, 43);
      p.rect("#50384f", 18, 61, 34, 13);
      p.rect("#b4799a", 18, 59, 34, 7);
      p.rect("#e5a7b0", 21, 59, 10, 5);
      plant(p, 188, 69, "#6aaf9b");
    }
    if (room.theme === "studio") {
      p.rect("#252434", 24, 17, 33, 35);
      p.rect("#a36887", 27, 20, 27, 29);
      p.poly("#eaa48f", [
        [28, 46],
        [41, 26],
        [53, 46],
      ]);
      lamp(p, 165, 39, !day);
      p.rect("#211f2d", 189, 30, 18, 26);
      p.rect("#ba769b", 193, 34, 10, 7);
    }
    if (room.theme === "lab") {
      for (const x of [26, 153]) {
        p.rect("#282d39", x, 25, 38, 33);
        p.rect("#527a75", x + 2, 27, 34, 24);
        for (let i = 0; i < 3; i++) {
          p.rect("#a9e5bd", x + 5 + i * 10, 31, 3, 10);
          p.rect(i % 2 ? "#d7ba7c" : "#81d8b0", x + 4 + i * 10, 39, 6, 8);
        }
      }
      plant(p, 196, 72, "#7bbc91");
    }
    if (room.theme === "office") {
      shelf(p, 26, 19, accent, 37);
      shelf(p, 164, 17, accent, 35);
      plant(p, 199, 68, "#9db37f");
      p.rect("#7b5a50", 16, 56, 29, 13);
      p.rect("#bc9272", 16, 56, 29, 3);
    }
    if (room.theme === "trading") {
      monitor(p, 22, 28, "#7fdfbc", true, true);
      monitor(p, 50, 24, "#8ac7ef", true, true);
      monitor(p, 149, 24, "#8ac7ef", true, true);
      monitor(p, 177, 29, "#7fdfbc", true, true);
      p.rect("#293044", 18, 50, 61, 3);
      p.rect("#293044", 146, 50, 61, 3);
    }
  }
  const props = [...room.props, ...agents.flatMap((agent) => agent.props)];
  props.forEach((prop, i) => {
    const x = i % 2 ? 201 : 12;
    const y = h - 36 - Math.floor(i / 2) * 20;
    if (prop.type === "terminal") monitor(p, x - 3, y - 10, accent);
    if (prop.type === "boxes") box(p, x, y, 15, 10);
    if (prop.type === "plant") plant(p, x + 2, y, accent);
    if (prop.type === "whiteboard")
      board(p, i % 2 ? 151 : 11, Math.max(8, y - 60), accent);
  });
  p.rect("#1d1c2a", 0, h - 4, 224, 4);
  p.rect("#8c77843d", 0, h - 4, 224, 1);
}
