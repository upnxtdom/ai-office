import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { readFile } from "node:fs/promises";
import { parseConfig, type OfficeConfig } from "../src/config/schema.ts";
import { route } from "./routes.ts";
import { localStorage } from "./storage/local.ts";
import { staticStorage } from "./storage/static.ts";
import { upstashStorage } from "./storage/upstash.ts";

export function nodeHandler(
  config: OfficeConfig,
  env: NodeJS.ProcessEnv | Record<string, string | undefined>,
  fallback: "local" | "static",
) {
  const mode = env.OFFICE_STORAGE || fallback;
  if (mode === "local") {
    const storage = localStorage(env.OFFICE_DATA_FILE);
    return (request: Request) =>
      route(request, {
        config,
        storage,
        secrets: env,
        mode,
        commit: storage.commit,
      });
  }
  if (
    mode === "upstash" &&
    env.UPSTASH_REDIS_REST_URL &&
    env.UPSTASH_REDIS_REST_TOKEN
  ) {
    const storage = upstashStorage(
      env.UPSTASH_REDIS_REST_URL,
      env.UPSTASH_REDIS_REST_TOKEN,
      config.agents.map((agent) => agent.id),
    );
    return (request: Request) =>
      route(request, {
        config,
        storage,
        secrets: env,
        mode,
        commit: storage.commit,
      });
  }
  if (mode === "static") {
    const storage = staticStorage(async () =>
      JSON.parse(await readFile("public/status.json", "utf8")),
    );
    return (request: Request) =>
      route(request, { config, storage, secrets: env, mode });
  }
  return async () =>
    Response.json(
      { error: "Choose local, static, or configure Upstash storage." },
      { status: 503 },
    );
}

export async function sendNode(
  req: IncomingMessage,
  res: ServerResponse,
  handle: (request: Request) => Promise<Response>,
) {
  const headers = new Headers();
  for (const [name, values] of Object.entries(req.headers)) {
    if (values !== undefined)
      headers.set(name, Array.isArray(values) ? values.join(", ") : values);
  }
  const init: RequestInit & { duplex?: "half" } = {
    method: req.method,
    headers,
  };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = Readable.toWeb(req) as ReadableStream<Uint8Array>;
    init.duplex = "half";
  }
  try {
    const request = new Request(
      new URL(req.url || "/", "http://localhost"),
      init,
    );
    const result = await handle(request);
    result.headers.forEach((value, name) => res.setHeader(name, value));
    res.statusCode = result.status;
    res.end(Buffer.from(await result.arrayBuffer()));
  } catch {
    res.statusCode = 400;
    res.end("Request could not be read.");
  }
}

export async function readConfig(
  file = process.env.OFFICE_CONFIG || "office.config.json",
) {
  return parseConfig(JSON.parse(await readFile(file, "utf8")), file);
}
