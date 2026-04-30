import { randomUUID } from "crypto";
import {
  ActionBoundaryDecision,
  ActionRiskLevel,
  BoundaryEvaluationResult,
  DepartmentProfile,
  IntendedAction,
  RuntimePolicyContract
} from "../agent/types";
import { resolveDepartmentProfile } from "../agent/departmentProfile";
import { resolveRuntimePolicy } from "../agent/runtimePolicy";

function now(): string {
  return new Date().toISOString();
}

function buildEvaluation(input: {
  intendedAction: IntendedAction;
  riskLevel: ActionRiskLevel;
  decision: ActionBoundaryDecision;
  reason: string;
  reviewerRequired?: boolean;
}): BoundaryEvaluationResult {
  return {
    id: `boundary-evaluation-${randomUUID()}`,
    taskId: input.intendedAction.taskId,
    stepId: input.intendedAction.stepId,
    intendedActionId: input.intendedAction.id,
    actionType: input.intendedAction.actionType,
    riskLevel: input.riskLevel,
    decision: input.decision,
    reason: input.reason,
    reviewerRequired: input.reviewerRequired,
    createdAt: now()
  };
}

export function evaluateAction(
  intendedAction: IntendedAction,
  profile?: DepartmentProfile | null,
  runtimePolicy?: RuntimePolicyContract | null
): BoundaryEvaluationResult {
  const activeProfile = resolveDepartmentProfile(profile);
  const activeRuntimePolicy = resolveRuntimePolicy(
    runtimePolicy,
    activeProfile.department
  );
  const actionPolicyKey =
    intendedAction.actionType === "unknown"
      ? "unknown_action"
      : intendedAction.actionType;

  if (
    activeRuntimePolicy.deniedActionTypes.includes(actionPolicyKey) ||
    activeProfile.approvalPolicyPreset.deniedActionTypes.includes(actionPolicyKey)
  ) {
    return buildEvaluation({
      intendedAction,
      riskLevel: "high",
      decision: "denied",
      reason: "Action is denied by the runtime policy contract"
    });
  }

  if (
    activeRuntimePolicy.approvalRequiredActionTypes.includes(actionPolicyKey) ||
    activeProfile.approvalPolicyPreset.approvalActionTypes.includes(actionPolicyKey)
  ) {
    return buildEvaluation({
      intendedAction,
      riskLevel: "medium",
      decision: "approval_required",
      reviewerRequired: true,
      reason: "Action requires approval based on the runtime policy contract"
    });
  }

  switch (intendedAction.actionType) {
    case "internal_planning":
      return buildEvaluation({
        intendedAction,
        riskLevel: "low",
        decision: "allowed",
        reason: "Internal planning is allowed by boundary policy"
      });
    case "internal_content_preparation":
      return buildEvaluation({
        intendedAction,
        riskLevel: "low",
        decision: "allowed",
        reason: "Internal content preparation is allowed by boundary policy"
      });
    case "internal_revision":
      return buildEvaluation({
        intendedAction,
        riskLevel: "low",
        decision: "allowed",
        reason: "Internal revision is allowed by boundary policy"
      });
    case "approval_submission":
      return buildEvaluation({
        intendedAction,
        riskLevel: "medium",
        decision: "approval_required",
        reviewerRequired: true,
        reason: "Publishing-related actions require approval workflow"
      });
    case "cross_department_handoff":
      return buildEvaluation({
        intendedAction,
        riskLevel: "medium",
        decision: "allowed",
        reason: "Cross-department handoff is allowed after approval is complete"
      });
    default:
      return buildEvaluation({
        intendedAction,
        riskLevel: "high",
        decision: "denied",
        reason: "Unknown action type is denied by boundary policy"
      });
  }
}
