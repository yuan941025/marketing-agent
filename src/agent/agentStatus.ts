import {
  AgentApprovalStatusSummary,
  AgentBoundaryStatusSummary,
  AgentCycleStatusSummary,
  AgentHealthStatus,
  AgentHandoffStatusSummary,
  AgentOutputStatusSummary,
  AgentQueueStatusSummary,
  AgentReadinessStatus,
  AgentStatusContract,
  AgentTaskStatusSummary,
  MarketingAgentState
} from "./types";
import { resolveDepartmentProfile } from "./departmentProfile";
import { selectNextRunnableTask } from "../queue/queueSelector";

function buildQueueSummary(state: MarketingAgentState): AgentQueueStatusSummary {
  return {
    total: state.taskQueue.length,
    queued: state.taskQueue.filter((item) => item.queueStatus === "queued").length,
    active: state.taskQueue.filter((item) => item.queueStatus === "active").length,
    blocked: state.taskQueue.filter((item) => item.queueStatus === "blocked").length,
    completed: state.taskQueue.filter((item) => item.queueStatus === "completed").length
  };
}

function buildTaskSummary(state: MarketingAgentState): AgentTaskStatusSummary {
  return {
    total: state.tasks.length,
    queued: state.tasks.filter((task) => task.status === "queued").length,
    inProgress: state.tasks.filter(
      (task) =>
        task.status === "in_progress" ||
        task.status === "blocked" ||
        task.status === "rejected"
    ).length,
    waitingApproval: state.tasks.filter(
      (task) =>
        task.status === "waiting_approval" ||
        task.status === "revision_requested"
    ).length,
    approved: state.tasks.filter((task) => task.status === "approved").length,
    completed: state.tasks.filter((task) => task.status === "completed").length,
    handedOff: state.tasks.filter((task) => task.status === "handed_off").length
  };
}

function buildApprovalSummary(
  state: MarketingAgentState
): AgentApprovalStatusSummary {
  return {
    totalSessions: state.approvalSessions.length,
    pending: state.approvalSessions.filter((session) => session.status === "pending")
      .length,
    revisionRequested: state.approvalSessions.filter(
      (session) => session.status === "revision_requested"
    ).length,
    approved: state.approvalSessions.filter((session) => session.status === "approved")
      .length,
    rejected: state.approvalSessions.filter((session) => session.status === "rejected")
      .length,
    resubmitted: state.approvalSessions.filter(
      (session) => session.status === "resubmitted"
    ).length
  };
}

function buildBoundarySummary(
  state: MarketingAgentState
): AgentBoundaryStatusSummary {
  return {
    totalIntendedActions: state.intendedActions.length,
    totalEvaluations: state.boundaryEvaluations.length,
    allowed: state.boundaryEvaluations.filter(
      (item) => item.decision === "allowed"
    ).length,
    approvalRequired: state.boundaryEvaluations.filter(
      (item) => item.decision === "approval_required"
    ).length,
    denied: state.boundaryEvaluations.filter((item) => item.decision === "denied")
      .length,
    openGates: state.executionGates.filter((gate) => gate.status === "open").length
  };
}

function buildHandoffSummary(state: MarketingAgentState): AgentHandoffStatusSummary {
  return {
    totalContracts: state.handoffContracts.length,
    validated: state.handoffContracts.filter(
      (contract) => contract.validationStatus === "validated"
    ).length,
    invalid: state.handoffContracts.filter(
      (contract) => contract.validationStatus === "invalid"
    ).length,
    queued: state.handoffContracts.filter(
      (contract) => contract.validationStatus === "queued"
    ).length,
    totalQueueItems: state.handoffQueue.length
  };
}

function buildOutputSummary(state: MarketingAgentState): AgentOutputStatusSummary {
  return {
    briefs: state.outputs.briefs.length,
    messageDrafts: state.outputs.messageDrafts.length,
    channelPlans: state.outputs.channelPlans.length,
    salesHandoffNotes: state.outputs.salesHandoffNotes.length
  };
}

function buildCycleSummary(state: MarketingAgentState): AgentCycleStatusSummary {
  return {
    totalCycles: state.operatingCycles.length,
    running: state.operatingCycles.filter((cycle) => cycle.status === "running").length,
    paused: state.operatingCycles.filter((cycle) => cycle.status === "paused").length,
    completed: state.operatingCycles.filter((cycle) => cycle.status === "completed")
      .length,
    currentCycleId: state.currentCycleId,
    latestCycleNumber: state.operatingCycles.reduce(
      (max, cycle) => Math.max(max, cycle.cycleNumber),
      0
    )
  };
}

function listMissingStatusStateFields(state: MarketingAgentState): string[] {
  const missing = !state.agentId?.trim() ? ["agentId"] : [];
  const requiredCollections = ["tasks", "taskQueue", "steps", "intendedActions", "boundaryEvaluations", "executionGates", "approvalSessions", "handoffContracts", "handoffValidations", "operatingCycles", "bootstrapHistory", "handoffQueue"] as const;
  missing.push(...requiredCollections.filter((fieldName) => !Array.isArray(state[fieldName])));
  if (!state.outputs || (["briefs", "messageDrafts", "channelPlans", "salesHandoffNotes"] as const).some((fieldName) => !Array.isArray(state.outputs[fieldName]))) {
    missing.push("outputs");
  }
  return missing;
}

function deriveBlockingReason(state: MarketingAgentState): string | undefined {
  const latestInvalidValidation = [...state.handoffValidations]
    .reverse()
    .find((validation) => !validation.isValid);

  if (latestInvalidValidation) {
    return latestInvalidValidation.reasons.join("; ");
  }

  const latestDeniedEvaluation = [...state.boundaryEvaluations]
    .reverse()
    .find((evaluation) => evaluation.decision === "denied");

  if (latestDeniedEvaluation) {
    return latestDeniedEvaluation.reason;
  }

  const revisionRequestedSession = [...state.approvalSessions]
    .reverse()
    .find((session) => session.status === "revision_requested");

  if (revisionRequestedSession) {
    return revisionRequestedSession.latestNote;
  }

  const pendingSession = [...state.approvalSessions]
    .reverse()
    .find(
      (session) =>
        session.status === "pending" || session.status === "resubmitted"
    );

  if (pendingSession) {
    return "Pending approval sessions require reviewer action";
  }

  const openGate = [...state.executionGates]
    .reverse()
    .find((gate) => gate.status === "open");

  if (openGate) {
    return openGate.reason;
  }

  return undefined;
}

export function deriveReadinessStatus(
  state: MarketingAgentState
): AgentReadinessStatus {
  const hasInvalidCoreShape =
    !state.agentId ||
    !Array.isArray(state.tasks) ||
    !Array.isArray(state.taskQueue) ||
    !Array.isArray(state.approvalSessions) ||
    !Array.isArray(state.executionGates) ||
    !Array.isArray(state.handoffContracts);

  if (hasInvalidCoreShape) {
    return "degraded";
  }

  const pendingApprovalCount = state.approvalSessions.filter(
    (session) => session.status === "pending" || session.status === "resubmitted"
  ).length;

  if (pendingApprovalCount > 0) {
    return "waiting_approval";
  }

  const hasQueuedHandoff =
    state.handoffContracts.some((contract) => contract.validationStatus === "queued") ||
    state.handoffQueue.length > 0;

  if (hasQueuedHandoff) {
    return "handoff_ready";
  }

  const selection = selectNextRunnableTask(state);

  if (selection.selectedTaskId) {
    return "runnable";
  }

  const activeTask = state.activeTaskId
    ? state.tasks.find((task) => task.id === state.activeTaskId)
    : undefined;

  if (activeTask?.status === "blocked") {
    return "blocked";
  }

  if (state.tasks.length === 0) {
    return "idle";
  }

  const allTasksDone = state.tasks.every(
    (task) => task.status === "completed" || task.status === "handed_off"
  );

  if (allTasksDone) {
    return "idle";
  }

  if (state.taskQueue.some((item) => item.queueStatus === "blocked")) {
    return "blocked";
  }

  return "degraded";
}

export function deriveHealthStatus(state: MarketingAgentState): AgentHealthStatus {
  const hasRunnableTask = selectNextRunnableTask(state).selectedTaskId !== null;
  const hasDeniedBlockedPath =
    state.boundaryEvaluations.some((item) => item.decision === "denied") &&
    state.taskQueue.some((item) => item.queueStatus === "blocked");

  if (hasDeniedBlockedPath && !hasRunnableTask) {
    return "blocked";
  }

  const needsAttention =
    state.handoffContracts.some((contract) => contract.validationStatus === "invalid") ||
    state.approvalSessions.some(
      (session) =>
        session.status === "revision_requested" || session.status === "rejected"
    ) ||
    state.executionGates.some((gate) => gate.status === "open");

  if (needsAttention) {
    return "attention_needed";
  }

  return "healthy";
}

export function buildStatusSummaryLine(contract: AgentStatusContract): string {
  switch (contract.readinessStatus) {
    case "waiting_approval":
      return `${contract.displayName} is waiting for approval with ${contract.approvals.pending + contract.approvals.resubmitted} pending approval session(s) and ${contract.queue.blocked} blocked task(s).`;
    case "handoff_ready":
      return `${contract.displayName} is handoff ready with ${contract.handoff.queued} queued handoff contract(s) and ${contract.handoff.totalQueueItems} handoff queue item(s).`;
    case "runnable":
      return `${contract.displayName} is runnable with ${contract.queue.active} active task(s), ${contract.queue.blocked} blocked task(s), and next step ${contract.nextSuggestedStep ?? "idle"}.`;
    case "blocked":
      return `${contract.displayName} is blocked with no runnable tasks. Reason: ${contract.blockingReason ?? "state requires review"}.`;
    case "idle":
      return `${contract.displayName} is idle with no runnable tasks.`;
    case "degraded":
    default:
      return `${contract.displayName} is degraded and requires state review before continuing. ${contract.blockingReason ?? "Required status fields are missing or invalid."}`;
  }
}

export function buildAgentStatusContract(
  state: MarketingAgentState,
  options: {
    templateId?: string;
    templateVersion?: string;
  } = {}
): AgentStatusContract {
  const profile = resolveDepartmentProfile(state.activeDepartmentProfile);
  const missingFields = listMissingStatusStateFields(state);
  if (missingFields.length > 0) {
    const blockingReason = `Missing required state fields: ${missingFields.join(", ")}`;
    return {
      agentId: state.agentId?.trim() || "unknown-agent",
      templateId: options.templateId,
      templateVersion: options.templateVersion,
      department: profile.department,
      displayName: profile.displayName,
      profileId: profile.id,
      bootstrapEnabledFeatures: ["bootstrap_status_unavailable"],
      readinessStatus: "degraded",
      healthStatus: "attention_needed",
      activeTaskId: state.activeTaskId ?? null,
      nextSuggestedStep: state.nextSuggestedStep ?? "idle",
      blockingReason,
      queue: { total: 0, queued: 0, active: 0, blocked: 0, completed: 0 }, tasks: { total: 0, queued: 0, inProgress: 0, waitingApproval: 0, approved: 0, completed: 0, handedOff: 0 }, approvals: { totalSessions: 0, pending: 0, revisionRequested: 0, approved: 0, rejected: 0, resubmitted: 0 }, boundary: { totalIntendedActions: 0, totalEvaluations: 0, allowed: 0, approvalRequired: 0, denied: 0, openGates: 0 }, handoff: { totalContracts: 0, validated: 0, invalid: 0, queued: 0, totalQueueItems: 0 }, outputs: { briefs: 0, messageDrafts: 0, channelPlans: 0, salesHandoffNotes: 0 }, cycles: { totalCycles: 0, running: 0, paused: 0, completed: 0, currentCycleId: state.currentCycleId ?? null, latestCycleNumber: 0 },
      updatedAt: state.updatedAt ?? new Date().toISOString(),
      statusSummaryLine: `${profile.displayName} is degraded because ${blockingReason.toLowerCase()}.`
    };
  }

  const latestBootstrap = state.bootstrapHistory[state.bootstrapHistory.length - 1];
  const activeTask = state.activeTaskId
    ? state.tasks.find((task) => task.id === state.activeTaskId)
    : undefined;
  const selection = selectNextRunnableTask(state);
  const fallbackNextSuggestedStep = selection.selectedTaskId
    ? selection.selectedTaskId === state.activeTaskId
      ? state.nextSuggestedStep ?? "idle"
      : "auto_select_next_task"
    : state.nextSuggestedStep ?? "idle";

  const contract: AgentStatusContract = {
    agentId: state.agentId,
    templateId: options.templateId,
    templateVersion: options.templateVersion,
    department: profile.department,
    displayName: profile.displayName,
    profileId: profile.id,
    bootstrapEnabledFeatures: latestBootstrap?.enabledFeatures.length ? latestBootstrap.enabledFeatures : ["bootstrap_status_unavailable"],
    readinessStatus: deriveReadinessStatus(state),
    healthStatus: deriveHealthStatus(state),
    activeTaskId: state.activeTaskId,
    activeTaskTitle: activeTask?.title,
    nextSuggestedStep: fallbackNextSuggestedStep,
    blockingReason: deriveBlockingReason(state),
    queue: buildQueueSummary(state),
    tasks: buildTaskSummary(state),
    approvals: buildApprovalSummary(state),
    boundary: buildBoundarySummary(state),
    handoff: buildHandoffSummary(state),
    outputs: buildOutputSummary(state),
    cycles: buildCycleSummary(state),
    updatedAt: new Date().toISOString(),
    statusSummaryLine: ""
  };

  contract.statusSummaryLine = buildStatusSummaryLine(contract);

  return contract;
}
