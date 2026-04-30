import { promises as fs } from "fs";
import path from "path";
import {
  createDefaultState,
  getRuntimeDataPath,
  getStateFilePath,
  loadState,
  resetState,
  saveState
} from "./stateStore";

declare const process: { exitCode?: number };

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

function assertCondition(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

async function cleanRuntime(): Promise<void> {
  await fs.rm(getRuntimeDataPath(), { recursive: true, force: true });
}

async function assertStateFileCreated(context: string): Promise<void> {
  assertCondition(
    await pathExists(getStateFilePath()),
    `${context}: expected state.json to be created`
  );
}

async function runStateInitializationSmoke(): Promise<void> {
  const stateFilePath = getStateFilePath();
  const runtimeDataPath = getRuntimeDataPath();
  const backupPath = path.resolve(
    path.dirname(runtimeDataPath),
    `.state-json-backup-${Date.now()}.json`
  );
  const hadExistingState = await pathExists(stateFilePath);

  if (hadExistingState) {
    await fs.mkdir(path.dirname(backupPath), { recursive: true });
    await fs.rename(stateFilePath, backupPath);
  }

  try {
    await cleanRuntime();
    const resetStateResult = await resetState();
    assertCondition(
      resetStateResult.agentId === "marketing-agent-v1",
      "resetState should return the default marketing state"
    );
    await assertStateFileCreated("resetState clean runtime");

    await cleanRuntime();
    await saveState({
      ...createDefaultState(),
      currentTask: "state-store-init-smoke"
    });
    const savedStateRaw = await fs.readFile(stateFilePath, "utf-8");
    assertCondition(
      savedStateRaw.includes("state-store-init-smoke"),
      "saveState should write state when runtime dir is missing"
    );
    await assertStateFileCreated("saveState missing runtime dir");

    await cleanRuntime();
    const loadedState = await loadState();
    assertCondition(
      loadedState.agentId === "marketing-agent-v1" && loadedState.department === "marketing",
      "loadState should return default state when state.json is missing"
    );
    await assertStateFileCreated("loadState missing file");
  } finally {
    await cleanRuntime();
    if (hadExistingState) {
      await fs.mkdir(runtimeDataPath, { recursive: true });
      await fs.rename(backupPath, stateFilePath);
    } else {
      await fs.rm(backupPath, { force: true });
    }
  }
}

runStateInitializationSmoke()
  .then(() => {
    console.log("state store init smoke: ok");
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.stack ?? error.message : String(error);
    console.error(message);
    process.exitCode = 1;
  });
