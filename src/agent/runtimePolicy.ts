import {
  AgentDepartment,
  RuntimePolicyContract,
  RuntimePolicySummary
} from "./types";

function now(): string {
  return new Date().toISOString();
}

export function getBaseRuntimePolicy(
  department: AgentDepartment
): RuntimePolicyContract {
  const timestamp = now();

  return {
    id: `${department}-runtime-policy`,
    policyName: `${department} runtime policy`,
    version: "v2.5.0",
    department,
    supportLevel: "mixed",
    approvalRequiredActionTypes: ["approval_submission"],
    deniedActionTypes: ["unknown_action", "unknown_command"],
    allowedSupervisorCommands: [
      "pause_cycle",
      "resume_cycle",
      "request_status_refresh",
      "approve_pending_session",
      "prioritize_task"
    ],
    allowedIntakeSourceDepartments: [department],
    allowedIntakeTargetDepartment: department,
    defaultHandoffTarget: department,
    allowedToolAdapters: ["file", "notify", "schedule"],
    notes: ["Base runtime policy for department agent reuse."],
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function getMarketingRuntimePolicy(): RuntimePolicyContract {
  const basePolicy = getBaseRuntimePolicy("marketing");

  return {
    ...basePolicy,
    id: "marketing-runtime-policy",
    policyName: "Marketing Runtime Policy",
    supportLevel: "mixed",
    allowedIntakeSourceDepartments: ["sales", "operations", "marketing"],
    allowedIntakeTargetDepartment: "marketing",
    defaultHandoffTarget: "sales",
    notes: [
      "Approval submission requires approval workflow.",
      "Unknown actions and unknown supervisor commands are denied.",
      "Marketing accepts intake from sales, operations, and marketing."
    ],
    updatedAt: now()
  };
}

export function resolveRuntimePolicy(
  policy?: RuntimePolicyContract | null,
  department: AgentDepartment = "marketing"
): RuntimePolicyContract {
  if (policy) {
    return policy;
  }

  if (department === "marketing") {
    return getMarketingRuntimePolicy();
  }

  return getBaseRuntimePolicy(department);
}

export function buildRuntimePolicySummary(
  policy: RuntimePolicyContract
): RuntimePolicySummary {
  return {
    policyId: policy.id,
    policyName: policy.policyName,
    version: policy.version,
    department: policy.department,
    supportLevel: policy.supportLevel,
    approvalRequiredCount: policy.approvalRequiredActionTypes.length,
    deniedActionCount: policy.deniedActionTypes.length,
    allowedSupervisorCommandCount: policy.allowedSupervisorCommands.length,
    allowedIntakeSourceCount: policy.allowedIntakeSourceDepartments.length,
    allowedToolAdapterCount: policy.allowedToolAdapters.length,
    summaryLine: `${policy.policyName} requires approval for ${policy.approvalRequiredActionTypes.length} action type(s), denies ${policy.deniedActionTypes.length} action type(s), allows ${policy.allowedSupervisorCommands.length} supervisor command(s), and supports ${policy.allowedToolAdapters.length} tool adapter(s).`
  };
}
