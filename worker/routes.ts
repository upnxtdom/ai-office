import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { stateSchema, type OfficeConfig } from "../src/config/schema.ts";
import { recordSchema } from "../src/lib/status.ts";
import { looksSensitive } from "../src/lib/sensitive.ts";
import { staticWriteMessage } from "./storage/static.ts";
import type { Commit, Storage } from "./storage/types.ts";

export type Secrets = {
  OFFICE_WRITE_TOKEN?: string;
  OFFICE_AGENT_TOKENS?: string;
};
export type RouteOptions = {
  config: OfficeConfig;
  storage: Storage;
  secrets: Secrets;
  mode: string;
  commit?: Commit;
};

const update = z.object({
  agent: z.string().max(48),
  state: stateSchema,
  message: z.string().max(140),
  publicMessage: z.string().max(140).optional(),
});
const batch = z.array(update).min(1).max(24);
const tokenMap = z.record(z.string(), z.string().min(1).max(512));
const digest = (value: string) => createHash("sha256").update(value).digest();
const json = (value: unknown, status = 200, headers: HeadersInit = {}) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
const error = (message: string, status: number, headers?: HeadersInit) =>
  json({ error: message }, status, headers);

function stripMarkup(value: string) {
  return value
    .replace(/<!--[\s\S]*?-->|<\/?[a-z][^<>]*>/gi, "")
    .replace(/[<>]/g, "")
    .replace(/[\s\p{Cc}]+/gu, " ")
    .trim();
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing request body");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let body = "",
    size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode());
      size += value.byteLength;
      if (size > 16_384) {
        await reader.cancel();
        throw new RangeError("Payload too large");
      }
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function route(
  request: Request,
  { config, storage, secrets, mode, commit }: RouteOptions,
): Promise<Response> {
  try {
    const path = new URL(request.url).pathname;
    if (path === "/api/health") {
      if (request.method !== "GET")
        return error("Use GET.", 405, { Allow: "GET" });
      return json({ ok: true, storage: mode });
    }
    if (path !== "/api/status" && path !== "/api/status/batch")
      return error("Unknown route.", 404);
    const agents = new Set(config.agents.map((agent) => agent.id));
    if (path === "/api/status" && request.method === "GET") {
      const records = recordSchema.array().parse(await storage.list());
      return json({
        storage: mode,
        records: records.filter((record) => agents.has(record.agent)),
      });
    }
    if (request.method !== "POST" || mode === "static")
      return error(
        mode === "static" && request.method === "POST"
          ? staticWriteMessage
          : "Method not allowed.",
        405,
        {
          Allow:
            path === "/api/status"
              ? mode === "static"
                ? "GET"
                : "GET, POST"
              : mode === "static"
                ? ""
                : "POST",
        },
      );
    if (!commit) return error("Writable storage is unavailable.", 503);
    const master = secrets.OFFICE_WRITE_TOKEN;
    const perAgent = secrets.OFFICE_AGENT_TOKENS
      ? tokenMap.parse(JSON.parse(secrets.OFFICE_AGENT_TOKENS))
      : {};
    const supplied = request.headers
      .get("Authorization")
      ?.match(/^Bearer ([^\s]{1,512})$/i)?.[1];
    const unauthorized = () =>
      error("A valid write token is required.", 401, {
        "WWW-Authenticate": "Bearer",
      });
    if (!supplied) return unauthorized();
    const hash = digest(supplied);
    const masterMatch = !!master && timingSafeEqual(hash, digest(master));
    const matches = new Set(
      Object.entries(perAgent)
        .filter(([, token]) => timingSafeEqual(hash, digest(token)))
        .map(([id]) => id),
    );
    if (!masterMatch && !matches.size) return unauthorized();
    if (
      request.headers
        .get("Content-Type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "application/json"
    )
      return error("Send application/json.", 415);
    let body: unknown;
    try {
      body = await readBody(request);
    } catch (cause) {
      return cause instanceof RangeError
        ? error("Payload too large.", 413)
        : error("Invalid JSON body.", 400);
    }
    const parsed =
      path === "/api/status"
        ? batch.safeParse([body])
        : batch.safeParse(
            Array.isArray(body)
              ? body
              : (body as { updates?: unknown } | null)?.updates,
          );
    if (!parsed.success)
      return error(
        "Use a known agent ID, valid state, and messages of up to 140 characters; batch accepts 1–24 updates.",
        400,
      );
    const updates = parsed.data;
    if (!masterMatch && updates.some((item) => !matches.has(item.agent)))
      return error("Token cannot report for this desk.", 403);
    if (updates.some((item) => !agents.has(item.agent)))
      return error("Unknown agent.", 404);
    if (new Set(updates.map((item) => item.agent)).size !== updates.length)
      return error("Include each agent once per batch.", 400);
    const privateValues = [master, ...Object.values(perAgent)].filter(
      (value): value is string => !!value,
    );
    const clean = updates.map(({ agent, state, message, publicMessage }) => ({
      agent,
      event: {
        state,
        message: stripMarkup(message),
        ...(publicMessage !== undefined
          ? { publicMessage: stripMarkup(publicMessage) }
          : {}),
        updatedAt: new Date().toISOString(),
      },
    }));
    if (
      clean.some(({ event }) =>
        [event.message, event.publicMessage ?? ""].some(
          (value) =>
            looksSensitive(value) ||
            privateValues.some((secret) => value.includes(secret)),
        ),
      )
    )
      return error(
        "Use public-safe plain words without sensitive details.",
        400,
      );
    const result = await commit(hash.toString("hex"), clean);
    if ("retryAfter" in result)
      return error("Too many updates. Try again later.", 429, {
        "Retry-After": String(result.retryAfter),
      });
    return json(
      path === "/api/status"
        ? { record: result.records[0] }
        : { records: result.records },
    );
  } catch {
    return error("Office storage or configuration is unavailable.", 503);
  }
}
