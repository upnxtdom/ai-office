import { DurableObject } from "cloudflare:workers";
import { parseConfig, type OfficeConfig } from "../src/config/schema.ts";
import type { StatusRecord } from "../src/lib/status.ts";
import { reserve, serialize, type Windows } from "./ratelimit.ts";
import { route, type Secrets } from "./routes.ts";
import { kvStorage, type KVBinding } from "./storage/kv.ts";
import { staticStorage } from "./storage/static.ts";
import {
  mergeEvent,
  type Commit,
  type Storage,
  type Update,
} from "./storage/types.ts";
import { upstashStorage } from "./storage/upstash.ts";

type Env = Secrets & {
  ASSETS: Fetcher;
  OFFICE_KV: KVBinding;
  OFFICE_COORDINATOR: DurableObjectNamespace<OfficeCoordinator>;
  OFFICE_STORAGE?: "kv" | "static" | "upstash";
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
};

const unavailable = () =>
  Response.json(
    { error: "Office storage or configuration is unavailable." },
    {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    },
  );

export class OfficeCoordinator extends DurableObject<Env> {
  private enqueue = serialize();
  private recent = new Map<string, StatusRecord>();

  async list(ids: string[]) {
    const missing = ids.filter((id) => !this.recent.has(id));
    const stored = await kvStorage(this.env.OFFICE_KV, missing).list();
    const found = new Map(stored.map((record) => [record.agent, record]));
    return ids.flatMap((id) => {
      const record = this.recent.get(id) ?? found.get(id);
      return record ? [record] : [];
    });
  }

  async report(tokenId: string, updates: Update[]) {
    return this.enqueue(async () => {
      const storage = kvStorage(this.env.OFFICE_KV, []);
      const rates = (await this.ctx.storage.get<Windows>("rate-windows")) ?? {};
      const reservation = reserve(rates, tokenId, updates);
      if (reservation.retryAfter) return { retryAfter: reservation.retryAfter };

      // KV allows a write to the same key once per second.
      const previous = await Promise.all(
        updates.map(
          ({ agent }) => this.recent.get(agent) ?? storage.get(agent),
        ),
      );
      const retryAfter = previous.some(
        (record) => record && Date.now() - Date.parse(record.updatedAt) < 1000,
      )
        ? 1
        : 0;
      if (retryAfter) return { retryAfter };
      const records = updates.map((update, index) =>
        mergeEvent(
          {
            ...update,
            event: { ...update.event, updatedAt: new Date().toISOString() },
          },
          previous[index],
        ),
      );
      await this.ctx.storage.put("rate-windows", reservation.windows);
      const results = await Promise.allSettled(
        records.map(async (record) => {
          await storage.put(record.agent, record);
          this.recent.set(record.agent, record);
        }),
      );
      if (results.some((result) => result.status === "rejected"))
        throw new Error("One or more desk updates could not be saved.");
      return { records };
    });
  }
}

let configPromise: Promise<OfficeConfig> | undefined;
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    try {
      const asset = async (path: string) => {
        const response = await env.ASSETS.fetch(
          new Request(new URL(path, url)),
        );
        if (!response.ok) throw new Error("Office asset unavailable.");
        return response.json();
      };
      configPromise ??= asset("/office-config.json")
        .then((value) => parseConfig(value))
        .catch((error) => {
          configPromise = undefined;
          throw error;
        });
      const config = await configPromise;
      const ids = config.agents.map((agent) => agent.id);
      const mode = env.OFFICE_STORAGE ?? "kv";
      let storage: Storage;
      let commit: Commit | undefined;
      if (mode === "static")
        storage = staticStorage(() => asset("/status.json"));
      else if (
        mode === "upstash" &&
        env.UPSTASH_REDIS_REST_URL &&
        env.UPSTASH_REDIS_REST_TOKEN
      ) {
        const redis = upstashStorage(
          env.UPSTASH_REDIS_REST_URL,
          env.UPSTASH_REDIS_REST_TOKEN,
          ids,
        );
        storage = redis;
        commit = redis.commit;
      } else if (mode === "kv" && env.OFFICE_KV && env.OFFICE_COORDINATOR) {
        const coordinator = env.OFFICE_COORDINATOR.get(
          env.OFFICE_COORDINATOR.idFromName("office"),
        );
        storage = {
          ...kvStorage(env.OFFICE_KV, ids),
          list: () => coordinator.list(ids),
        };
        commit = (token, updates) => coordinator.report(token, updates);
      } else return unavailable();
      return route(request, { config, storage, secrets: env, mode, commit });
    } catch {
      return unavailable();
    }
  },
};
