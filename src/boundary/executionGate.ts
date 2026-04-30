import { randomUUID } from "crypto";
import {
  BoundaryEvaluationResult,
  ExecutionGateRecord,
  IntendedAction,
  MarketingAgentState
} from "../agent/types";

function now(): string {
  return new Date().toISOString();
}

function getGateById(
  state: MarketingAgentState,
  gateId: string
): ExecutionGateRecord | undefined {
  return state.executionGates.find((gate) => gate.id === gateId);
}

export function openExecutionGate(
  state: MarketingAgentState,
  taskId: string,
  intendedAction: IntendedAction,
  evaluation: BoundaryEvaluationResult,
  linkedApprovalSessionId?: string
): ExecutionGateRecord {
  const existing = getGateByActionId(state, intendedAction.id);

  if (existing) {
    if (linkedApprovalSessionId) {
      existing.linkedApprovalSessionId = linkedApprovalSessionId;
      existing.updatedAt = now();
    }

    return existing;
  }

  const timestamp = now();
  const gate: ExecutionGateRecord = {
    id: `execution-gate-${randomUUID()}`,
    taskId,
    intendedActionId: intendedAction.id,
    decision: evaluation.decision,
    status: evaluation.decision === "denied" ? "denied" : "open",
    reason: evaluation.reason,
    linkedApprovalSessionId,
    createdAt: timestamp,
    updatedAt: timestamp
  };

  state.executionGates.push(gate);

  return gate;
}

export function resolveGateApproved(
  state: MarketingAgentState,
  gateId: string
): ExecutionGateRecord {
  const gate = getGateById(state, gateId);

  if (!gate) {
    throw new Error(`Execution gate not found: ${gateId}`);
  }

  gate.status = "approved";
  gate.updatedAt = now();
  return gate;
}

export function resolveGateDenied(
  state: MarketingAgentState,
  gateId: string
): ExecutionGateRecord {
  const gate = getGateById(state, gateId);

  if (!gate) {
    throw new Error(`Execution gate not found: ${gateId}`);
  }

  gate.status = "denied";
  gate.updatedAt = now();
  return gate;
}

export function completeGate(
  state: MarketingAgentState,
  gateId: string
): ExecutionGateRecord {
  const gate = getGateById(state, gateId);

  if (!gate) {
    throw new Error(`Execution gate not found: ${gateId}`);
  }

  gate.status = "completed";
  gate.updatedAt = now();
  return gate;
}

export function reopenGate(
  state: MarketingAgentState,
  gateId: string
): ExecutionGateRecord {
  const gate = getGateById(state, gateId);

  if (!gate) {
    throw new Error(`Execution gate not found: ${gateId}`);
  }

  gate.status = "open";
  gate.updatedAt = now();
  return gate;
}

export function listOpenGates(state: MarketingAgentState): ExecutionGateRecord[] {
  return state.executionGates.filter((gate) => gate.status === "open");
}

export function getGateByActionId(
  state: MarketingAgentState,
  intendedActionId: string
): ExecutionGateRecord | undefined {
  return state.executionGates.find((gate) => gate.intendedActionId === intendedActionId);
}

export function getLatestGateByTaskId(
  state: MarketingAgentState,
  taskId: string
): ExecutionGateRecord | undefined {
  return [...state.executionGates].reverse().find((gate) => gate.taskId === taskId);
}

export function getGateByApprovalSessionId(
  state: MarketingAgentState,
  approvalSessionId: string
): ExecutionGateRecord | undefined {
  return state.executionGates.find(
    (gate) => gate.linkedApprovalSessionId === approvalSessionId
  );
}
