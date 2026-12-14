import { useEffect, useState } from "react";
import type { OfficeConfig } from "../config/schema";
import { demoTimeline, seedDemo } from "./demo";
import { responseSchema, type StatusMap } from "./status";

type Feed = {
  records: StatusMap;
  pulses: Record<string, number>;
  source: "Connecting" | "Live" | "Static" | "Offline";
};
const baseline: Feed = { records: {}, pulses: {}, source: "Connecting" };
const configured = Number(import.meta.env.VITE_POLL_MS || 10_000);
const pollMs = Number.isFinite(configured)
  ? Math.max(1000, configured)
  : 10_000;

function updateFeed(
  previous: Feed,
  records: StatusMap,
  source: Feed["source"],
): Feed {
  const pulses: Feed["pulses"] = { ...previous.pulses };
  for (const [id, record] of Object.entries(records)) {
    if (
      record?.state === "done" &&
      (previous.records[id]?.updatedAt !== record.updatedAt ||
        previous.records[id]?.state !== "done")
    ) {
      pulses[id] = performance.now();
    }
  }
  return { records, pulses, source };
}

export function useStatus(config: OfficeConfig, demo: boolean, speed: number) {
  const [feed, setFeed] = useState<Feed>(() =>
    demo ? { ...baseline, records: seedDemo(config) } : baseline,
  );

  useEffect(() => {
    let timer: number | undefined;
    let current: AbortController | undefined;
    let step = 0;
    let staticHost = false;
    let closed = false;
    const agents = config.agents.filter(
      (agent) => !agent.archived && !agent.human && !agent.placeholder,
    );

    function demoUpdate() {
      if (!agents.length) return;
      const [state, message] = demoTimeline[step % demoTimeline.length];
      const agent = agents[Math.floor(step / 2) % agents.length].id;
      const event = {
        state,
        message,
        publicMessage: message,
        updatedAt: new Date().toISOString(),
      };
      step++;
      setFeed((previous) =>
        updateFeed(
          previous,
          {
            ...previous.records,
            [agent]: {
              agent,
              ...event,
              events: [event, ...(previous.records[agent]?.events ?? [])].slice(
                0,
                5,
              ),
            },
          },
          previous.source,
        ),
      );
    }

    async function fetchStatus(controller: AbortController) {
      const signal = controller.signal;
      const options = { signal, cache: "no-store" } as const;
      try {
        let response = await fetch(
          staticHost ? "./status.json" : "./api/status",
          options,
        );
        if (
          !staticHost &&
          (response.status === 404 ||
            response.headers.get("Content-Type")?.includes("text/html"))
        ) {
          staticHost = true;
          response = await fetch("./status.json", options);
        }
        if (!response.ok) throw new Error("Status unavailable");
        const raw = await response.json();
        const payload = responseSchema.parse(raw);
        const source =
          staticHost || payload.storage === "static" ? "Static" : "Live";
        const records: StatusMap = Object.fromEntries(
          payload.records.map((record) => [record.agent, record]),
        );
        if (!closed && !signal.aborted)
          setFeed((previous) => updateFeed(previous, records, source));
      } catch {
        if (!closed && !signal.aborted)
          setFeed((previous) => ({ ...previous, source: "Offline" }));
      }
    }

    function schedule(delay: number) {
      if (!closed && !document.hidden) timer = window.setTimeout(tick, delay);
    }

    function tick() {
      if (closed || document.hidden) return;
      if (demo) {
        demoUpdate();
        schedule(2400 / speed);
      } else {
        const controller = new AbortController();
        current = controller;
        const start = performance.now();
        const timeout = window.setTimeout(
          () => controller.abort(),
          Math.max(800, pollMs - 100),
        );
        void fetchStatus(controller).finally(() => {
          window.clearTimeout(timeout);
          if (current === controller) {
            current = undefined;
            if (controller.signal.aborted && !closed && !document.hidden) {
              setFeed((previous) => ({ ...previous, source: "Offline" }));
            }
            schedule(Math.max(0, pollMs - (performance.now() - start)));
          }
        });
      }
    }

    function visibilityChange() {
      window.clearTimeout(timer);
      current?.abort();
      current = undefined;
      if (!document.hidden) {
        if (demo) schedule(2400 / speed);
        else tick();
      }
    }

    document.addEventListener("visibilitychange", visibilityChange);
    visibilityChange();
    return () => {
      closed = true;
      window.clearTimeout(timer);
      current?.abort();
      document.removeEventListener("visibilitychange", visibilityChange);
    };
  }, [config, demo, speed]);
  return feed;
}
