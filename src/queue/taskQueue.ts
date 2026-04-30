import {
  MarketingAgentState,
  MarketingTaskStatus,
  TaskQueueItem,
  TaskQueuePriority,
  TaskQueueStatus
} from "../agent/types";

function now(): string {
  return new Date().toISOString();
}

function getQueueItemByTaskId(
  state: MarketingAgentState,
  taskId: string
): TaskQueueItem | undefined {
  return state.taskQueue.find((item) => item.taskId === taskId);
}

function setQueueStatus(
  state: MarketingAgentState,
  taskId: string,
  queueStatus: TaskQueueStatus
): TaskQueueItem {
  const queueItem = getQueueItemByTaskId(state, taskId);

  if (!queueItem) {
    throw new Error(`Queue item not found for task: ${taskId}`);
  }

  queueItem.queueStatus = queueStatus;
  queueItem.updatedAt = now();

  return queueItem;
}

export function enqueueTask(
  state: MarketingAgentState,
  taskId: string,
  priority: TaskQueuePriority = "normal"
): TaskQueueItem {
  const existing = getQueueItemByTaskId(state, taskId);

  if (existing) {
    return existing;
  }

  const timestamp = now();
  const enqueueOrder =
    state.taskQueue.reduce((max, item) => Math.max(max, item.enqueueOrder), 0) + 1;
  const queueItem: TaskQueueItem = {
    taskId,
    priority,
    queueStatus: "queued",
    enqueueOrder,
    lastRoutedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp
  };

  state.taskQueue.push(queueItem);

  return queueItem;
}

export function clearActiveTask(state: MarketingAgentState): void {
  state.activeTaskId = null;

  state.taskQueue.forEach((item) => {
    if (item.queueStatus === "active") {
      item.queueStatus = "queued";
      item.updatedAt = now();
    }
  });
}

export function markTaskActive(
  state: MarketingAgentState,
  taskId: string
): TaskQueueItem {
  clearActiveTask(state);
  const queueItem = setQueueStatus(state, taskId, "active");
  const timestamp = now();

  queueItem.lastRoutedAt = timestamp;
  queueItem.updatedAt = timestamp;
  state.activeTaskId = taskId;
  state.queueCursor += 1;

  return queueItem;
}

export function markTaskBlocked(
  state: MarketingAgentState,
  taskId: string
): TaskQueueItem {
  if (state.activeTaskId === taskId) {
    state.activeTaskId = null;
  }

  return setQueueStatus(state, taskId, "blocked");
}

export function markTaskCompleted(
  state: MarketingAgentState,
  taskId: string
): TaskQueueItem {
  if (state.activeTaskId === taskId) {
    state.activeTaskId = null;
  }

  return setQueueStatus(state, taskId, "completed");
}

export function syncQueueWithTaskStatus(
  state: MarketingAgentState,
  taskId: string,
  taskStatus: MarketingTaskStatus
): TaskQueueItem {
  const queueItem = getQueueItemByTaskId(state, taskId);

  if (!queueItem) {
    throw new Error(`Queue item not found for task: ${taskId}`);
  }

  switch (taskStatus) {
    case "waiting_approval":
    case "revision_requested":
    case "blocked":
    case "rejected":
      return markTaskBlocked(state, taskId);
    case "completed":
    case "handed_off":
      return markTaskCompleted(state, taskId);
    default:
      if (state.activeTaskId === taskId) {
        queueItem.queueStatus = "active";
      } else {
        queueItem.queueStatus = "queued";
      }

      queueItem.updatedAt = now();
      return queueItem;
  }
}

export function getQueueItems(state: MarketingAgentState): TaskQueueItem[] {
  return state.taskQueue;
}

export function getActiveQueueItem(
  state: MarketingAgentState
): TaskQueueItem | undefined {
  return state.taskQueue.find((item) => item.queueStatus === "active");
}

export function updateTaskPriority(
  state: MarketingAgentState,
  taskId: string,
  priority: TaskQueuePriority
): TaskQueueItem {
  const queueItem = getQueueItemByTaskId(state, taskId);

  if (!queueItem) {
    throw new Error(`Queue item not found for task: ${taskId}`);
  }

  queueItem.priority = priority;
  queueItem.lastRoutedAt = now();
  queueItem.updatedAt = now();

  return queueItem;
}

export function prioritizeTask(
  state: MarketingAgentState,
  taskId: string
): TaskQueueItem {
  return updateTaskPriority(state, taskId, "high");
}
