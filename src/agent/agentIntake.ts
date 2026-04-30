import { randomUUID } from "crypto";
import {
  InterAgentIntakeContract,
  InterAgentIntakeDecision,
  InterAgentIntakeReceipt,
  InterAgentIntakeSummary,
  MarketingAgentState
} from "./types";
import { createTask } from "../lifecycle/taskLifecycle";
import { resolveRuntimePolicy } from "./runtimePolicy";

function now(): string {
  return new Date().toISOString();
}

export function createInterAgentIntakeContract(input: {
  sourceAgentId: string;
  sourceDepartment: InterAgentIntakeContract["sourceDepartment"];
  targetDepartment: InterAgentIntakeContract["targetDepartment"];
  taskTitle: string;
  taskSummary: string;
  requestedAction: string;
  attachedOutputIds?: string[];
  priority: InterAgentIntakeContract["priority"];
  note?: string;
}): InterAgentIntakeContract {
  return {
    id: `inter-agent-intake-${randomUUID()}`,
    sourceAgentId: input.sourceAgentId,
    sourceDepartment: input.sourceDepartment,
    targetDepartment: input.targetDepartment,
    taskTitle: input.taskTitle,
    taskSummary: input.taskSummary,
    requestedAction: input.requestedAction,
    attachedOutputIds: input.attachedOutputIds ?? [],
    priority: input.priority,
    note: input.note,
    createdAt: now()
  };
}

export function evaluateInterAgentIntake(
  state: MarketingAgentState,
  contract: InterAgentIntakeContract
): InterAgentIntakeDecision {
  const runtimePolicy = resolveRuntimePolicy(
    state.activeRuntimePolicy,
    state.department
  );
  let decision: InterAgentIntakeDecision["decision"] = "accepted";
  let reason = "intake contract accepted";

  if (
    !runtimePolicy.allowedIntakeSourceDepartments.includes(contract.sourceDepartment)
  ) {
    decision = "rejected";
    reason = "source department not allowed by runtime policy";
  } else if (
    contract.targetDepartment !== runtimePolicy.allowedIntakeTargetDepartment
  ) {
    decision = "rejected";
    reason = "target department mismatch";
  } else if (!contract.taskTitle.trim()) {
    decision = "rejected";
    reason = "task title is required";
  } else if (!contract.requestedAction.trim()) {
    decision = "rejected";
    reason = "requested action is required";
  } else if (!["high", "normal", "low"].includes(contract.priority)) {
    decision = "rejected";
    reason = "invalid priority value";
  }

  return {
    id: `inter-agent-intake-decision-${randomUUID()}`,
    intakeContractId: contract.id,
    decision,
    reason,
    createdAt: now()
  };
}

function createInterAgentIntakeReceipt(input: {
  intakeContractId: string;
  status: InterAgentIntakeReceipt["status"];
  createdTaskId?: string;
  summary: string;
}): InterAgentIntakeReceipt {
  return {
    id: `inter-agent-intake-receipt-${randomUUID()}`,
    intakeContractId: input.intakeContractId,
    status: input.status,
    createdTaskId: input.createdTaskId,
    summary: input.summary,
    createdAt: now()
  };
}

export function acceptInterAgentIntake(
  state: MarketingAgentState,
  contract: InterAgentIntakeContract,
  reason = "intake contract accepted"
): {
  decision: InterAgentIntakeDecision;
  receipt: InterAgentIntakeReceipt;
} {
  state.interAgentIntakeContracts.push(contract);

  const decision: InterAgentIntakeDecision = {
    id: `inter-agent-intake-decision-${randomUUID()}`,
    intakeContractId: contract.id,
    decision: "accepted",
    reason,
    createdAt: now()
  };

  state.interAgentIntakeDecisions.push(decision);

  const goal =
    contract.taskSummary.trim().length > 0
      ? `${contract.taskSummary} Requested action: ${contract.requestedAction}.`
      : `Requested action: ${contract.requestedAction}.`;

  const task = createTask(state, {
    title: contract.taskTitle,
    goal,
    priority: contract.priority
  });

  const receipt = createInterAgentIntakeReceipt({
    intakeContractId: contract.id,
    status: "converted",
    createdTaskId: task.id,
    summary: `converted inter-agent intake into internal task ${task.title}`
  });

  state.interAgentIntakeReceipts.push(receipt);

  return { decision, receipt };
}

export function rejectInterAgentIntake(
  state: MarketingAgentState,
  contract: InterAgentIntakeContract,
  reason: string
): {
  decision: InterAgentIntakeDecision;
  receipt: InterAgentIntakeReceipt;
} {
  state.interAgentIntakeContracts.push(contract);

  const decision: InterAgentIntakeDecision = {
    id: `inter-agent-intake-decision-${randomUUID()}`,
    intakeContractId: contract.id,
    decision: "rejected",
    reason,
    createdAt: now()
  };

  const receipt = createInterAgentIntakeReceipt({
    intakeContractId: contract.id,
    status: "rejected",
    summary: `rejected inter-agent intake: ${reason}`
  });

  state.interAgentIntakeDecisions.push(decision);
  state.interAgentIntakeReceipts.push(receipt);

  return { decision, receipt };
}

export function listInterAgentIntakes(
  state: MarketingAgentState
): InterAgentIntakeContract[] {
  return state.interAgentIntakeContracts;
}

export function listInterAgentIntakeDecisions(
  state: MarketingAgentState
): InterAgentIntakeDecision[] {
  return state.interAgentIntakeDecisions;
}

export function listInterAgentIntakeReceipts(
  state: MarketingAgentState
): InterAgentIntakeReceipt[] {
  return state.interAgentIntakeReceipts;
}

export function buildInterAgentIntakeSummary(
  state: MarketingAgentState
): InterAgentIntakeSummary {
  return {
    totalIntakes: state.interAgentIntakeContracts.length,
    acceptedIntakes: state.interAgentIntakeDecisions.filter(
      (decision) => decision.decision === "accepted"
    ).length,
    rejectedIntakes: state.interAgentIntakeDecisions.filter(
      (decision) => decision.decision === "rejected"
    ).length,
    convertedIntakes: state.interAgentIntakeReceipts.filter(
      (receipt) => receipt.status === "converted"
    ).length
  };
}
