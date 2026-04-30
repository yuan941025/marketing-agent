import { PermissionResult } from "../agent/types";

const approvalRequiredActions = new Set([
  "publish_campaign",
  "send_external_message",
  "spend_budget"
]);

export function canExecute(action: string): PermissionResult {
  if (approvalRequiredActions.has(action)) {
    return {
      action,
      requiresApproval: true,
      reason: "Manual approval is required for this action."
    };
  }

  return {
    action,
    requiresApproval: false,
    reason: "Action is allowed within the current agent boundary."
  };
}
