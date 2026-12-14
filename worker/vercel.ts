import { nodeHandler, readConfig } from "./node.ts";

let handler: Promise<ReturnType<typeof nodeHandler>> | undefined;
export async function vercel(request: Request) {
  try {
    if (
      process.env.OFFICE_STORAGE === "local" ||
      process.env.OFFICE_STORAGE === "kv"
    ) {
      return Response.json(
        { error: "Choose upstash or static for Vercel." },
        { status: 503 },
      );
    }
    const storage =
      process.env.OFFICE_STORAGE ??
      (process.env.UPSTASH_REDIS_REST_URL ? "upstash" : "static");
    handler ??= readConfig()
      .then((config) =>
        nodeHandler(
          config,
          { ...process.env, OFFICE_STORAGE: storage },
          "static",
        ),
      )
      .catch((error) => {
        handler = undefined;
        throw error;
      });
    return await (
      await handler
    )(request);
  } catch {
    return Response.json(
      { error: "Office storage or configuration is unavailable." },
      { status: 503 },
    );
  }
}
