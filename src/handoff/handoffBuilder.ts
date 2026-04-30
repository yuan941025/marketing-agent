import {
  DepartmentHandoffContract,
  HandoffPayload,
  MarketingAgentState,
  MarketingTask
} from "../agent/types";
import { resolveDepartmentProfile } from "../agent/departmentProfile";
import { resolveRuntimePolicy } from "../agent/runtimePolicy";
import { getApprovalSessionByTaskId } from "../approvals/approvalInbox";
import { getAttachedOutputIds } from "../outputs/outputStore";

export function buildSalesHandoffContractData(
  task: MarketingTask,
  state: MarketingAgentState
): Omit<
  DepartmentHandoffContract,
  "id" | "validationStatus" | "createdAt" | "updatedAt"
> {
  const approvalSession = getApprovalSessionByTaskId(state, task.id);
  const profile = resolveDepartmentProfile(state.activeDepartmentProfile);
  const runtimePolicy = resolveRuntimePolicy(
    state.activeRuntimePolicy,
    profile.department
  );

  return {
    contractType: "marketing_to_sales_handoff",
    fromDepartment: profile.department,
    toDepartment: runtimePolicy.defaultHandoffTarget as typeof profile.defaultHandoffTarget,
    taskId: task.id,
    taskTitle: task.title,
    taskSummary: `${task.title}: ${task.goal}`,
    recommendedNextAction: "Contact interested leads and schedule demos",
    attachedOutputIds: getAttachedOutputIds(state, task.id),
    approvalSessionId: approvalSession?.id,
    approvalStatus: approvalSession?.status
  };
}

export function buildSalesHandoffPayload(
  contract: DepartmentHandoffContract
): HandoffPayload {
  return {
    contractId: contract.id,
    taskId: contract.taskId,
    taskTitle: contract.taskTitle,
    fromDepartment: contract.fromDepartment,
    toDepartment: contract.toDepartment,
    taskSummary: contract.taskSummary,
    recommendedNextAction: contract.recommendedNextAction,
    attachedOutputIds: contract.attachedOutputIds,
    validationStatus: "queued",
    createdAt: new Date().toISOString()
  };
}

export function buildSalesHandoff(
  task: MarketingTask,
  state: MarketingAgentState
): HandoffPayload {
  const contractData = buildSalesHandoffContractData(task, state);

  return {
    contractId: `preview-contract-${task.id}`,
    taskId: contractData.taskId,
    taskTitle: contractData.taskTitle,
    fromDepartment: contractData.fromDepartment,
    toDepartment: contractData.toDepartment,
    taskSummary: contractData.taskSummary,
    recommendedNextAction: contractData.recommendedNextAction,
    attachedOutputIds: contractData.attachedOutputIds,
    validationStatus: "queued",
    createdAt: new Date().toISOString()
  };
}
