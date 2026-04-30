import { randomUUID } from "crypto";
import {
  DepartmentHandoffContract,
  HandoffValidationResult,
  MarketingAgentState
} from "../agent/types";
import { getApprovalSessionById, getApprovalSessionByTaskId } from "../approvals/approvalInbox";
import { getAttachedOutputIds } from "../outputs/outputStore";

export function validateHandoffContract(
  contract: DepartmentHandoffContract,
  state: MarketingAgentState
): HandoffValidationResult {
  const reasons: string[] = [];
  const task = state.tasks.find((item) => item.id === contract.taskId);

  if (!task) {
    reasons.push("task not found");
  } else if (
    task.status !== "approved" &&
    task.status !== "completed" &&
    task.status !== "handed_off"
  ) {
    reasons.push("task not eligible for handoff");
  }

  const approvalSession =
    (contract.approvalSessionId
      ? getApprovalSessionById(state, contract.approvalSessionId)
      : undefined) ?? getApprovalSessionByTaskId(state, contract.taskId);

  if (!approvalSession) {
    reasons.push("approval session not found");
  } else if (approvalSession.status !== "approved") {
    reasons.push("approval session is not approved");
  }

  if (contract.attachedOutputIds.length === 0) {
    reasons.push("attached output ids are required");
  } else {
    const availableOutputIds = new Set(getAttachedOutputIds(state, contract.taskId));

    contract.attachedOutputIds.forEach((outputId) => {
      if (!availableOutputIds.has(outputId)) {
        reasons.push(`attached output id not found: ${outputId}`);
      }
    });
  }

  if (contract.fromDepartment !== "marketing") {
    reasons.push("fromDepartment must be marketing");
  }

  if (contract.toDepartment !== "sales") {
    reasons.push("toDepartment must be sales");
  }

  const validation: HandoffValidationResult = {
    id: `handoff-validation-${randomUUID()}`,
    contractId: contract.id,
    taskId: contract.taskId,
    isValid: reasons.length === 0,
    reasons,
    checkedAt: new Date().toISOString()
  };

  state.handoffValidations.push(validation);

  return validation;
}
