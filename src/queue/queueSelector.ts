import {
  MarketingAgentState,
  PlannerSuggestion,
  QueueSelectionResult,
  TaskQueueItem,
  TaskQueuePriority
} from "../agent/types";
import { decideNextSuggestedStep } from "../planner/nextStepPlanner";
import { getActiveQueueItem, getQueueItems } from "./taskQueue";

const priorityRank: Record<TaskQueuePriority, number> = {
  high: 0,
  normal: 1,
  low: 2
};

function isRunnable(state: MarketingAgentState, taskId: string): boolean {
  const task = state.tasks.find((item) => item.id === taskId);

  if (!task) {
    return false;
  }

  if (task.status === "completed" || task.status === "handed_off") {
    return false;
  }

  const nextStep = decideNextSuggestedStep(state, taskId);

  return (
    nextStep !== "waiting_for_approval" &&
    nextStep !== "idle_for_review" &&
    nextStep !== "completed" &&
    nextStep !== "idle"
  );
}

function sortQueueItems(items: TaskQueueItem[]): TaskQueueItem[] {
  return [...items].sort((left, right) => {
    const priorityDelta = priorityRank[left.priority] - priorityRank[right.priority];

    if (priorityDelta !== 0) {
      return priorityDelta;
    }

    return left.enqueueOrder - right.enqueueOrder;
  });
}

export function selectNextRunnableTask(
  state: MarketingAgentState
): QueueSelectionResult {
  const queueItems = sortQueueItems(getQueueItems(state));
  const runnableItems = queueItems.filter((item) => isRunnable(state, item.taskId));
  const skippedTaskIds = queueItems
    .filter((item) => !runnableItems.some((candidate) => candidate.taskId === item.taskId))
    .map((item) => item.taskId);

  if (runnableItems.length === 0) {
    return {
      selectedTaskId: null,
      reason: "no_runnable_task",
      skippedTaskIds
    };
  }

  const bestCandidate = runnableItems[0];
  const currentActive = getActiveQueueItem(state);

  if (currentActive && currentActive.taskId === bestCandidate.taskId) {
    return {
      selectedTaskId: currentActive.taskId,
      reason: "kept_current_active",
      skippedTaskIds
    };
  }

  return {
    selectedTaskId: bestCandidate.taskId,
    reason: "switched_to_next_runnable_task",
    skippedTaskIds
  };
}
