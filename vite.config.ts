import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { nodeHandler, sendNode } from "./worker/node.ts";
import { parseConfig } from "./src/config/schema.ts";

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  const file = env.OFFICE_CONFIG || "office.config.json";
  const config = parseConfig(
    JSON.parse(readFileSync(resolve(file), "utf8")),
    file,
  );
  const source = JSON.stringify(config);
  return {
    plugins: [
      react(),
      {
        name: "office-config",
        configureServer(server) {
          const devVars = resolve(".dev.vars");
          const fileEnv = {
            ...env,
            ...(() => {
              try {
                return parseEnv(readFileSync(devVars, "utf8"));
              } catch (error) {
                if ((error as NodeJS.ErrnoException).code === "ENOENT")
                  return {};
                throw error;
              }
            })(),
            ...process.env,
          };
          const localEnv =
            fileEnv.OFFICE_STORAGE === "kv"
              ? { ...fileEnv, OFFICE_STORAGE: "local" }
              : fileEnv;
          const handle = nodeHandler(config, localEnv, "local");
          server.middlewares.use((req, res, next) => {
            if (req.url?.startsWith("/api/")) void sendNode(req, res, handle);
            else next();
          });
          server.middlewares.use("/office-config.json", (_req, res) => {
            res.setHeader("Content-Type", "application/json");
            res.end(source);
          });
        },
        generateBundle() {
          this.emitFile({
            type: "asset",
            fileName: "office-config.json",
            source,
          });
        },
      },
    ],
  };
});
