import { MarketingAgentState, PlannerSuggestion } from "../agent/types";
import { getApprovalSessionByTaskId } from "../approvals/approvalInbox";
import { getLatestGateByTaskId, listOpenGates } from "../boundary/executionGate";
import { getContractByTaskId } from "../handoff/handoffContract";
import { findTaskStep, getTaskById } from "../lifecycle/taskLifecycle";
import { getTaskOutputs } from "../outputs/outputStore";

export function decideNextSuggestedStep(
  state: MarketingAgentState,
  taskId?: string
): PlannerSuggestion {
  const targetTaskId = taskId ?? state.activeTaskId;

  if (!targetTaskId) {
    return "define_campaign_goal";
  }

  const targetTask = getTaskById(state, targetTaskId);

  if (!targetTask) {
    return "define_campaign_goal";
  }

  if (targetTask.status === "blocked") {
    return "idle_for_review";
  }

  if (targetTask.status === "completed" || targetTask.status === "handed_off") {
    return "idle";
  }

  const goalStep = findTaskStep(state, targetTask.id, "define_campaign_goal");
  const handoff = state.handoffQueue.find((item) => item.taskId === targetTask.id);
  const handoffContract = getContractByTaskId(state, targetTask.id);
  const outputs = getTaskOutputs(state, targetTask.id);
  const hasCoreOutputs =
    outputs.briefs.length > 0 &&
    outputs.messageDrafts.length > 0 &&
    outputs.channelPlans.length > 0;
  const approvalSession = getApprovalSessionByTaskId(state, targetTask.id);
  const latestGate = getLatestGateByTaskId(state, targetTask.id);
  const openGate = listOpenGates(state).find((gate) => gate.taskId === targetTask.id);

  if (!goalStep || goalStep.status !== "done") {
    return "define_campaign_goal";
  }

  if (!hasCoreOutputs) {
    return "prepare_campaign_brief";
  }

  if (latestGate?.decision === "denied" || latestGate?.status === "denied") {
    return "idle_for_review";
  }

  if (handoffContract?.validationStatus === "invalid") {
    return "idle_for_review";
  }

  if (
    approvalSession &&
    (approvalSession.status === "revision_requested" ||
      approvalSession.status === "rejected")
  ) {
    return "revise_campaign_outputs";
  }

  if (
    (openGate && openGate.decision === "approval_required") ||
    approvalSession?.status === "pending" ||
    approvalSession?.status === "resubmitted"
  ) {
    return "waiting_for_approval";
  }

  if (!approvalSession) {
    return "request_approval";
  }

  if (handoffContract?.validationStatus === "queued" || handoff) {
    return "completed";
  }

  if (
    approvalSession.status === "approved" &&
    (!handoffContract ||
      handoffContract.validationStatus === "draft" ||
      handoffContract.validationStatus === "validated")
  ) {
    return "handoff_to_sales";
  }

  return "idle";
}
