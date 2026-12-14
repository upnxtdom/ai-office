import { z } from "zod";

export const themes = [
  "penthouse",
  "workshop",
  "lounge",
  "studio",
  "lab",
  "office",
  "trading",
  "closet",
] as const;
export const states = [
  "idle",
  "working",
  "done",
  "blocked",
  "waiting",
] as const;
export const stateSchema = z.enum(states);
export const displayStateSchema = z.enum([...states, "archived", "stale"]);
const id = z
  .string()
  .max(48)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a kebab-case ID");
const name = z.string().trim().min(1).max(48);
const color = z.string().regex(/^#[\da-f]{6}$/i, "Use a six-digit hex color");
const prop = z.object({
  label: name,
  type: z.enum(["terminal", "boxes", "plant", "whiteboard"]),
});

export const configSchema = z
  .object({
    office: z.object({
      name,
      owner: name,
      timezone: z.string().refine((value) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: value });
          return true;
        } catch {
          return false;
        }
      }, "Use an IANA timezone such as America/Los_Angeles"),
    }),
    departments: z
      .array(
        z.object({
          id,
          name,
          theme: z.enum(themes),
          props: z.array(prop).default([]),
        }),
      )
      .min(1)
      .max(12),
    agents: z
      .array(
        z.object({
          id,
          name,
          dept: id,
          label: z.string().trim().min(1).max(24),
          role: z.string().trim().min(1).max(96),
          avatar: z.object({
            color,
            accessory: z
              .enum(["none", "antenna", "glasses", "cap", "headphones", "bow"])
              .default("none"),
            skin: color.optional(),
          }),
          human: z.boolean().optional(),
          archived: z.boolean().optional(),
          placeholder: z.boolean().optional(),
          reportsTo: id.optional(),
          demoState: displayStateSchema.default("idle"),
          props: z.array(prop).default([]),
        }),
      )
      .min(1),
  })
  .superRefine(({ departments, agents }, context) => {
    const rooms = new Set<string>();
    const byId = new Map(agents.map((agent) => [agent.id, agent]));
    const seen = new Set<string>();
    const counts = new Map<string, number>();
    const issue = (path: (string | number)[], message: string) =>
      context.addIssue({ code: "custom", path, message });
    departments.forEach((room, index) => {
      if (rooms.has(room.id))
        issue(["departments", index, "id"], "Duplicate room ID");
      rooms.add(room.id);
    });
    agents.forEach((agent, index) => {
      if (seen.has(agent.id))
        issue(["agents", index, "id"], "Duplicate agent ID");
      seen.add(agent.id);
      if (!rooms.has(agent.dept))
        issue(["agents", index, "dept"], "Choose an existing department");
      const count = (counts.get(agent.dept) ?? 0) + 1;
      counts.set(agent.dept, count);
      if (count > 6)
        issue(["agents", index, "dept"], "A room can have up to six desks");
      const chain = new Set([agent.id]);
      let manager = agent.reportsTo;
      while (manager) {
        if (chain.has(manager)) {
          issue(
            ["agents", index, "reportsTo"],
            "Reporting lines cannot form a cycle",
          );
          break;
        }
        if (!byId.has(manager)) {
          issue(["agents", index, "reportsTo"], "Choose an existing agent");
          break;
        }
        chain.add(manager);
        manager = byId.get(manager)?.reportsTo;
      }
    });
  });

export type OfficeConfig = z.infer<typeof configSchema>;
export type Agent = OfficeConfig["agents"][number];
export type Department = OfficeConfig["departments"][number];
export type State = z.infer<typeof stateSchema>;
export type DisplayState = z.infer<typeof displayStateSchema>;

export function parseConfig(
  value: unknown,
  file = "office.config.json",
): OfficeConfig {
  const result = configSchema.safeParse(value);
  if (result.success) return result.data;
  throw new Error(
    `${file}:\n${result.error.issues.map((issue) => `  ${issue.path.join(".") || "config"}: ${issue.message}`).join("\n")}`,
  );
}
