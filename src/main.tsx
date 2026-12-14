import { createRoot } from "react-dom/client";
import { App } from "./App";
import { parseConfig } from "./config/schema";

const root = createRoot(document.getElementById("root")!);
fetch("./office-config.json")
  .then(async (response) => {
    if (!response.ok) throw new Error("Could not load office-config.json");
    root.render(<App config={parseConfig(await response.json())} />);
  })
  .catch((error: Error) =>
    root.render(<main role="alert">{error.message}</main>),
  );
