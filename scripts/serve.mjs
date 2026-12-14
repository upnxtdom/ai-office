import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import sirv from "sirv";
import { parseConfig } from "../src/config/schema.ts";
import { nodeHandler, sendNode } from "../worker/node.ts";

const file = "dist/office-config.json";
const port = Number(process.env.OFFICE_PORT || 4179);
const config = parseConfig(JSON.parse(await readFile(file, "utf8")), file);
const handle = nodeHandler(config, process.env, "local");
const serve = sirv("dist", { dev: true });
createServer((req, res) => {
  if (req.url?.startsWith("/api/")) void sendNode(req, res, handle);
  else
    serve(req, res, () => {
      res.statusCode = 404;
      res.end("Not found");
    });
}).listen(port, "127.0.0.1", () =>
  console.log(`${config.office.name} on http://127.0.0.1:${port}/`),
);
