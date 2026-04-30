import { randomUUID } from "crypto";
import {
  HandoffPayload,
  MarketingAgentState,
  MarketingStep,
  MarketingTask,
  StepName,
  TaskQueuePriority
} from "../agent/types";
import {
  enqueueTask,
  markTaskActive,
  syncQueueWithTaskStatus
} from "../queue/taskQueue";

interface CreateTaskInput {
  title: string;
  goal: string;
  priority?: TaskQueuePriority;
}

function now(): string {
  return new Date().toISOString();
}

function touchTask(task: MarketingTask, status?: MarketingTask["status"]): MarketingTask {
  if (status) {
    task.status = status;
  }

  task.updatedAt = now();
  return task;
}

function touchStep(
  step: MarketingStep,
  status?: MarketingStep["status"],
  outputSummary?: string
): MarketingStep {
  if (status) {
    step.status = status;
  }

  if (outputSummary) {
    step.outputSummary = outputSummary;
  }

  step.updatedAt = now();
  return step;
}

export function getTaskById(
  state: MarketingAgentState,
  taskId: string
): MarketingTask | undefined {
  return state.tasks.find((task) => task.id === taskId);
}

export function getActiveTask(state: MarketingAgentState): MarketingTask | undefined {
  return state.activeTaskId ? getTaskById(state, state.activeTaskId) : undefined;
}

export function getTaskSteps(
  state: MarketingAgentState,
  taskId: string
): MarketingStep[] {
  return state.steps.filter((step) => step.taskId === taskId);
}

export function findTaskStep(
  state: MarketingAgentState,
  taskId: string,
  stepName: StepName
): MarketingStep | undefined {
  return state.steps.find((step) => step.taskId === taskId && step.name === stepName);
}

export function createTask(
  state: MarketingAgentState,
  input: CreateTaskInput
): MarketingTask {
  const timestamp = now();
  const task: MarketingTask = {
    id: `task-${randomUUID()}`,
    title: input.title,
    goal: input.goal,
    status: "queued",
    createdAt: timestamp,
    updatedAt: timestamp
  };

  state.tasks.push(task);
  enqueueTask(state, task.id, input.priority ?? "normal");

  return task;
}

export function setTaskStatus(
  state: MarketingAgentState,
  taskId: string,
  status: MarketingTask["status"]
): MarketingTask {
  const task = getTaskById(state, taskId);

  if (!task) {
    throw new Error(`Task not found: ${taskId}`);
  }

  const nextTask = touchTask(task, status);
  syncQueueWithTaskStatus(state, taskId, nextTask.status);

  return nextTask;
}

export function startTask(
  state: MarketingAgentState,
  taskId: string
): MarketingTask {
  const task = getTaskById(state, taskId);

  if (!task) {
    throw new Error(`Task not found: ${taskId}`);
  }

  state.currentTask = task.title;
  markTaskActive(state, task.id);

  if (task.status === "queued") {
    return touchTask(task, "in_progress");
  }

  return touchTask(task);
}

export function ensureStep(
  state: MarketingAgentState,
  taskId: string,
  stepName: StepName,
  requiresApproval: boolean
): MarketingStep {
  const existing = findTaskStep(state, taskId, stepName);

  if (existing) {
    return existing;
  }

  const timestamp = now();
  const step: MarketingStep = {
    id: `step-${randomUUID()}`,
    taskId,
    name: stepName,
    status: "pending",
    requiresApproval,
    createdAt: timestamp,
    updatedAt: timestamp
  };

  state.steps.push(step);

  return step;
}

export function startStep(
  state: MarketingAgentState,
  stepId: string
): MarketingStep {
  const step = state.steps.find((item) => item.id === stepId);

  if (!step) {
    throw new Error(`Step not found: ${stepId}`);
  }

  return touchStep(step, "running");
}

export function completeStep(
  state: MarketingAgentState,
  stepId: string,
  outputSummary: string
): MarketingStep {
  const step = state.steps.find((item) => item.id === stepId);

  if (!step) {
    throw new Error(`Step not found: ${stepId}`);
  }

  const task = getTaskById(state, step.taskId);

  if (task) {
    state.currentTask = task.title;
    state.lastCompletedStep = step.name;

    if (task.status === "queued") {
      touchTask(task, "in_progress");
    } else {
      touchTask(task);
    }

    syncQueueWithTaskStatus(state, task.id, task.status);
  }

  return touchStep(step, "done", outputSummary);
}

export function blockStep(
  state: MarketingAgentState,
  stepId: string,
  outputSummary: string
): MarketingStep {
  const step = state.steps.find((item) => item.id === stepId);

  if (!step) {
    throw new Error(`Step not found: ${stepId}`);
  }

  const nextStep = touchStep(step, "blocked", outputSummary);
  const task = getTaskById(state, step.taskId);

  if (task) {
    syncQueueWithTaskStatus(state, task.id, task.status);
  }

  return nextStep;
}

export function markTaskWaitingApproval(
  state: MarketingAgentState,
  taskId: string
): MarketingTask {
  return setTaskStatus(state, taskId, "waiting_approval");
}

export function markTaskRevisionRequested(
  state: MarketingAgentState,
  taskId: string
): MarketingTask {
  return setTaskStatus(state, taskId, "revision_requested");
}

export function markTaskBlocked(
  state: MarketingAgentState,
  taskId: string
): MarketingTask {
  return setTaskStatus(state, taskId, "blocked");
}

export function markTaskRejected(
  state: MarketingAgentState,
  taskId: string
): MarketingTask {
  return setTaskStatus(state, taskId, "rejected");
}

export function approveTask(
  state: MarketingAgentState,
  taskId: string
): MarketingTask {
  return setTaskStatus(state, taskId, "approved");
}

export function completeTask(
  state: MarketingAgentState,
  taskId: string
): MarketingTask {
  return setTaskStatus(state, taskId, "completed");
}

export function queueSalesHandoff(
  state: MarketingAgentState,
  handoff: HandoffPayload
): HandoffPayload {
  const existing = state.handoffQueue.find(
    (item) => item.contractId === handoff.contractId
  );

  if (existing) {
    return existing;
  }

  state.handoffQueue.push(handoff);

  return handoff;
}
