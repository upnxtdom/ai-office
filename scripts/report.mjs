#!/usr/bin/env node
const args = process.argv.slice(2);
if (args[0] === "report") args.shift();
const [agent, state, message, publicMessage] = args;
const { OFFICE_URL, OFFICE_TOKEN } = process.env;
if (
  !agent ||
  !["idle", "working", "done", "blocked", "waiting"].includes(state) ||
  message === undefined ||
  message.length > 140 ||
  (publicMessage?.length ?? 0) > 140 ||
  !OFFICE_URL ||
  !OFFICE_TOKEN
) {
  console.error(
    'Set OFFICE_URL and OFFICE_TOKEN, then run ai-office report <agent> <state> "<message>" ["<recording-safe message>"].',
  );
  process.exitCode = 1;
} else {
  try {
    const endpoint = new URL("/api/status", OFFICE_URL);
    if (
      endpoint.protocol !== "https:" &&
      !(
        endpoint.protocol === "http:" &&
        ["127.0.0.1", "localhost", "[::1]"].includes(endpoint.hostname)
      )
    ) {
      throw new Error("Use HTTPS or a local loopback URL.");
    }
    const response = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OFFICE_TOKEN}`,
      },
      body: JSON.stringify({ agent, state, message, publicMessage }),
    });
    if (!response.ok)
      throw new Error(`Office returned HTTP ${response.status}.`);
    console.log(`${agent}: ${state}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
