import { randomUUID } from "crypto";
import { MarketingAgentState, OperatingCycle } from "../agent/types";
import { createCycleSnapshot } from "./cycleSnapshot";

function now(): string {
  return new Date().toISOString();
}

function getLatestCycle(state: MarketingAgentState): OperatingCycle | undefined {
  return [...state.operatingCycles].sort(
    (left, right) => right.cycleNumber - left.cycleNumber
  )[0];
}

function getLatestClosedCycle(state: MarketingAgentState): OperatingCycle | undefined {
  return [...state.operatingCycles]
    .filter((cycle) => cycle.status !== "running")
    .sort((left, right) => right.cycleNumber - left.cycleNumber)[0];
}

function getUnfinishedTaskIds(state: MarketingAgentState): string[] {
  return state.tasks
    .filter((task) => task.status !== "completed" && task.status !== "handed_off")
    .map((task) => task.id);
}

function appendNote(cycle: OperatingCycle, note?: string): void {
  if (!note) {
    return;
  }

  cycle.notes.push(note);
}

function syncCompletedTaskIds(
  cycle: OperatingCycle,
  state: MarketingAgentState
): void {
  cycle.completedTaskIds = state.tasks
    .filter((task) => task.status === "completed" || task.status === "handed_off")
    .map((task) => task.id);
}

export function getCurrentCycle(
  state: MarketingAgentState
): OperatingCycle | undefined {
  return state.currentCycleId
    ? state.operatingCycles.find((cycle) => cycle.id === state.currentCycleId)
    : undefined;
}

export function listOperatingCycles(
  state: MarketingAgentState
): OperatingCycle[] {
  return state.operatingCycles;
}

export function startOperatingCycle(
  state: MarketingAgentState,
  note?: string
): OperatingCycle {
  const currentCycle = getCurrentCycle(state);

  if (currentCycle && currentCycle.status === "running") {
    appendNote(currentCycle, note);
    currentCycle.updatedAt = now();
    return currentCycle;
  }

  const cycleId = `operating-cycle-${randomUUID()}`;
  const latestCycle = getLatestCycle(state);
  const latestClosedCycle = getLatestClosedCycle(state);
  const unfinishedTaskIds = getUnfinishedTaskIds(state);
  const openingSnapshot = createCycleSnapshot(state, cycleId);

  state.cycleSnapshots.push(openingSnapshot);

  const cycle: OperatingCycle = {
    id: cycleId,
    cycleNumber: (latestCycle?.cycleNumber ?? 0) + 1,
    status: "running",
    startedAt: openingSnapshot.capturedAt,
    resumeFromCycleId:
      unfinishedTaskIds.length > 0 ? latestClosedCycle?.id : undefined,
    openingSnapshot,
    summary:
      unfinishedTaskIds.length > 0 && latestClosedCycle
        ? `Cycle ${(latestCycle?.cycleNumber ?? 0) + 1} started with unfinished work from cycle ${latestClosedCycle.cycleNumber}`
        : `Cycle ${(latestCycle?.cycleNumber ?? 0) + 1} started`,
    createdTaskIds: [],
    resumedTaskIds: [],
    completedTaskIds: [],
    notes: note ? [note] : [],
    updatedAt: openingSnapshot.capturedAt
  };

  state.operatingCycles.push(cycle);
  state.currentCycleId = cycle.id;

  return cycle;
}

export function resumeCycleFromPreviousState(
  state: MarketingAgentState,
  note?: string
): OperatingCycle {
  const cycle = getCurrentCycle(state) ?? startOperatingCycle(state, note);
  const latestClosedCycle = getLatestClosedCycle(state);
  const unfinishedTaskIds = getUnfinishedTaskIds(state);

  if (!cycle.resumeFromCycleId && latestClosedCycle) {
    cycle.resumeFromCycleId = latestClosedCycle.id;
  }

  cycle.resumedTaskIds = Array.from(
    new Set([...cycle.resumedTaskIds, ...unfinishedTaskIds])
  );
  appendNote(
    cycle,
    note ??
      (unfinishedTaskIds.length > 0
        ? `Resumed unfinished tasks: ${unfinishedTaskIds.length}`
        : "No unfinished tasks found to resume")
  );
  cycle.summary =
    cycle.resumeFromCycleId && unfinishedTaskIds.length > 0
      ? `Cycle ${cycle.cycleNumber} resumed ${unfinishedTaskIds.length} unfinished tasks`
      : `Cycle ${cycle.cycleNumber} resumed without unfinished tasks`;
  cycle.updatedAt = now();

  return cycle;
}

export function pauseCurrentCycle(
  state: MarketingAgentState,
  note?: string
): OperatingCycle {
  const cycle = getCurrentCycle(state);

  if (!cycle) {
    throw new Error("No running operating cycle to pause.");
  }

  const closingSnapshot = createCycleSnapshot(state, cycle.id);

  state.cycleSnapshots.push(closingSnapshot);
  cycle.status = "paused";
  cycle.endedAt = closingSnapshot.capturedAt;
  cycle.closingSnapshot = closingSnapshot;
  syncCompletedTaskIds(cycle, state);
  appendNote(cycle, note);
  cycle.summary = `Cycle ${cycle.cycleNumber} paused with ${getUnfinishedTaskIds(state).length} unfinished tasks`;
  cycle.updatedAt = closingSnapshot.capturedAt;
  state.currentCycleId = null;

  return cycle;
}

export function completeCurrentCycle(
  state: MarketingAgentState,
  note?: string
): OperatingCycle {
  const cycle = getCurrentCycle(state);

  if (!cycle) {
    throw new Error("No running operating cycle to complete.");
  }

  const closingSnapshot = createCycleSnapshot(state, cycle.id);

  state.cycleSnapshots.push(closingSnapshot);
  cycle.status = "completed";
  cycle.endedAt = closingSnapshot.capturedAt;
  cycle.closingSnapshot = closingSnapshot;
  syncCompletedTaskIds(cycle, state);
  appendNote(cycle, note);
  cycle.summary =
    `Cycle ${cycle.cycleNumber} completed with ${cycle.completedTaskIds.length} completed tasks ` +
    `and ${getUnfinishedTaskIds(state).length} unfinished tasks remaining`;
  cycle.updatedAt = closingSnapshot.capturedAt;
  state.currentCycleId = null;

  return cycle;
}
