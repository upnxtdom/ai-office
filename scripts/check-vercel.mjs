import assert from "node:assert/strict";
import health from "../output/vercel-runtime/api/health.js";
import status from "../output/vercel-runtime/api/status.js";
import batch from "../output/vercel-runtime/api/status/batch.js";

process.env.OFFICE_STORAGE = "static";
const origin = "http://localhost";
const healthResponse = await health.fetch(new Request(origin + "/api/health"));
assert.deepEqual(await healthResponse.json(), { ok: true, storage: "static" });

const statusResponse = await status.fetch(new Request(origin + "/api/status"));
assert.equal(statusResponse.status, 200);
const { records } = await statusResponse.json();
assert.ok(records.length > 0);

for (const [path, handler] of [
  ["/api/status", status],
  ["/api/status/batch", batch],
]) {
  const response = await handler.fetch(
    new Request(origin + path, { method: "POST" }),
  );
  assert.equal(response.status, 405);
}

console.log("Compiled Vercel routes passed.");
