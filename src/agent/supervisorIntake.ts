import { randomUUID } from "crypto";
import {
  MarketingAgentState,
  SupervisorCommand,
  SupervisorCommandDecision,
  SupervisorCommandReceipt,
  SupervisorCommandSummary
} from "./types";
import { buildAgentStatusContract } from "./agentStatus";
import {
  approveSession,
  listPendingApprovalSessions
} from "../approvals/approvalInbox";
import {
  getCurrentCycle,
  pauseCurrentCycle,
  resumeCycleFromPreviousState
} from "../cycles/operatingCycle";
import { prioritizeTask } from "../queue/taskQueue";
import { resolveRuntimePolicy } from "./runtimePolicy";

function now(): string {
  return new Date().toISOString();
}

function hasUnfinishedWork(state: MarketingAgentState): boolean {
  return state.tasks.some(
    (task) => task.status !== "completed" && task.status !== "handed_off"
  );
}

function hasPausedCycle(state: MarketingAgentState): boolean {
  return state.operatingCycles.some((cycle) => cycle.status === "paused");
}

export function createSupervisorCommand(input: {
  commandType: SupervisorCommand["commandType"];
  issuedBy: string;
  targetTaskId?: string;
  payload?: Record<string, unknown>;
  note?: string;
}): SupervisorCommand {
  return {
    id: `supervisor-command-${randomUUID()}`,
    commandType: input.commandType,
    issuedBy: input.issuedBy,
    targetTaskId: input.targetTaskId,
    payload: input.payload,
    note: input.note,
    createdAt: now()
  };
}

export function evaluateSupervisorCommand(
  state: MarketingAgentState,
  command: SupervisorCommand
): SupervisorCommandDecision {
  const runtimePolicy = resolveRuntimePolicy(
    state.activeRuntimePolicy,
    state.department
  );
  let decision: SupervisorCommandDecision["decision"] = "accepted";
  let reason = "command accepted";

  if (!runtimePolicy.allowedSupervisorCommands.includes(command.commandType)) {
    return {
      id: `supervisor-decision-${randomUUID()}`,
      commandId: command.id,
      decision: "rejected",
      reason:
        command.commandType === "unknown_command"
          ? "unknown supervisor command"
          : "command type not allowed by runtime policy",
      createdAt: now()
    };
  }

  switch (command.commandType) {
    case "pause_cycle":
      if (!getCurrentCycle(state)) {
        decision = "rejected";
        reason = "no running cycle to pause";
      }
      break;
    case "resume_cycle":
      if (getCurrentCycle(state) || (!hasPausedCycle(state) && !hasUnfinishedWork(state))) {
        decision = "rejected";
        reason = "no paused cycle or unfinished work to resume";
      }
      break;
    case "request_status_refresh":
      break;
    case "approve_pending_session":
      if (listPendingApprovalSessions(state).length === 0) {
        decision = "rejected";
        reason = "no pending approval session";
      }
      break;
    case "prioritize_task":
      if (
        !command.targetTaskId ||
        !state.taskQueue.some((item) => item.taskId === command.targetTaskId)
      ) {
        decision = "rejected";
        reason = "target task not found in queue";
      }
      break;
    case "unknown_command":
    default:
      decision = "rejected";
      reason = "unknown supervisor command";
      break;
  }

  return {
    id: `supervisor-decision-${randomUUID()}`,
    commandId: command.id,
    decision,
    reason,
    createdAt: now()
  };
}

export function createSupervisorCommandReceipt(input: {
  commandId: string;
  commandType: SupervisorCommand["commandType"];
  status: SupervisorCommandReceipt["status"];
  summary: string;
}): SupervisorCommandReceipt {
  return {
    id: `supervisor-receipt-${randomUUID()}`,
    commandId: input.commandId,
    commandType: input.commandType,
    status: input.status,
    summary: input.summary,
    createdAt: now()
  };
}

export function executeSupervisorCommand(
  state: MarketingAgentState,
  command: SupervisorCommand
): SupervisorCommandReceipt {
  switch (command.commandType) {
    case "pause_cycle": {
      const cycle = pauseCurrentCycle(
        state,
        command.note ?? "Paused by supervisor command"
      );
      return createSupervisorCommandReceipt({
        commandId: command.id,
        commandType: command.commandType,
        status: "executed",
        summary: `paused cycle ${cycle.id}`
      });
    }
    case "resume_cycle": {
      const cycle = resumeCycleFromPreviousState(
        state,
        command.note ?? "Resumed by supervisor command"
      );
      return createSupervisorCommandReceipt({
        commandId: command.id,
        commandType: command.commandType,
        status: "executed",
        summary: `resumed cycle ${cycle.id}`
      });
    }
    case "request_status_refresh": {
      const status = buildAgentStatusContract(state);
      return createSupervisorCommandReceipt({
        commandId: command.id,
        commandType: command.commandType,
        status: "executed",
        summary: `status refreshed: ${status.statusSummaryLine}`
      });
    }
    case "approve_pending_session": {
      const pendingSessions = listPendingApprovalSessions(state);

      if (pendingSessions.length === 0) {
        throw new Error("no pending approval session");
      }

      const session = approveSession(
        state,
        pendingSessions[0].id,
        command.issuedBy,
        command.note ?? "Approved by supervisor command"
      );
      return createSupervisorCommandReceipt({
        commandId: command.id,
        commandType: command.commandType,
        status: "executed",
        summary: `approved pending session ${session.id}`
      });
    }
    case "prioritize_task": {
      if (!command.targetTaskId) {
        throw new Error("target task not found in queue");
      }

      const queueItem = prioritizeTask(state, command.targetTaskId);
      return createSupervisorCommandReceipt({
        commandId: command.id,
        commandType: command.commandType,
        status: "executed",
        summary: `prioritized task ${queueItem.taskId} to ${queueItem.priority}`
      });
    }
    default:
      throw new Error("unknown supervisor command");
  }
}

export function listSupervisorCommands(
  state: MarketingAgentState
): SupervisorCommand[] {
  return state.supervisorCommands;
}

export function listSupervisorCommandDecisions(
  state: MarketingAgentState
): SupervisorCommandDecision[] {
  return state.supervisorCommandDecisions;
}

export function listSupervisorCommandReceipts(
  state: MarketingAgentState
): SupervisorCommandReceipt[] {
  return state.supervisorCommandReceipts;
}

export function buildSupervisorCommandSummary(
  state: MarketingAgentState
): SupervisorCommandSummary {
  return {
    totalCommands: state.supervisorCommands.length,
    acceptedCommands: state.supervisorCommandDecisions.filter(
      (decision) => decision.decision === "accepted"
    ).length,
    rejectedCommands: state.supervisorCommandDecisions.filter(
      (decision) => decision.decision === "rejected"
    ).length,
    executedCommands: state.supervisorCommandReceipts.filter(
      (receipt) => receipt.status === "executed"
    ).length,
    failedCommands: state.supervisorCommandReceipts.filter(
      (receipt) => receipt.status === "failed"
    ).length
  };
}
