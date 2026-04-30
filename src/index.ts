import { runDemo } from "./demo/runDemo";

declare const process: { exitCode?: number };

runDemo().catch((error: unknown) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
