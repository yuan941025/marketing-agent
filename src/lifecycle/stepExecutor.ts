import {
  ApprovalSession,
  BoundaryEvaluationResult,
  DepartmentHandoffContract,
  DepartmentProfile,
  ExecutionGateRecord,
  ExecutionReceipt,
  HandoffPayload,
  HandoffValidationResult,
  IntendedAction,
  MarketingAgentState,
  StepName,
  ToolResult
} from "../agent/types";
import { resolveDepartmentProfile } from "../agent/departmentProfile";
import { requestApprovalSession } from "../approvals/approvalInbox";
import { evaluateAction } from "../boundary/actionBoundary";
import { classifyStepToAction } from "../boundary/actionClassifier";
import {
  completeGate,
  getGateByApprovalSessionId,
  openExecutionGate
} from "../boundary/executionGate";
import {
  buildSalesHandoffContractData,
  buildSalesHandoffPayload,
} from "../handoff/handoffBuilder";
import {
  createHandoffContract,
  markContractInvalid,
  markContractQueued,
  markContractValidated
} from "../handoff/handoffContract";
import { validateHandoffContract } from "../handoff/handoffValidator";
import {
  createCampaignBrief,
  createCampaignMessageDraft,
  createChannelPlan,
  createSalesHandoffNote
} from "../outputs/outputBuilder";
import {
  appendBrief,
  appendChannelPlan,
  appendMessageDraft,
  appendSalesHandoffNote,
  getTaskOutputs
} from "../outputs/outputStore";
import { createExecutionReceipt } from "../receipts/executionReceipt";
import { ToolRegistry } from "../tools/toolRegistry";
import {
  blockStep,
  completeStep,
  completeTask,
  ensureStep,
  getTaskById,
  markTaskBlocked,
  queueSalesHandoff,
  setTaskStatus,
  startStep
} from "./taskLifecycle";

export interface StepExecutionResult {
  receipt: ExecutionReceipt;
  intendedAction: IntendedAction;
  boundaryEvaluation: BoundaryEvaluationResult;
  gate?: ExecutionGateRecord;
  approvalSession?: ApprovalSession;
  handoff?: HandoffPayload;
  handoffContract?: DepartmentHandoffContract;
  handoffValidation?: HandoffValidationResult;
  toolResult?: ToolResult;
}

function buildOutputsSummary(state: MarketingAgentState, taskId: string): string {
  const outputs = getTaskOutputs(state, taskId);

  return [
    `briefs=${outputs.briefs.length}`,
    `messageDrafts=${outputs.messageDrafts.length}`,
    `channelPlans=${outputs.channelPlans.length}`,
    `salesHandoffNotes=${outputs.salesHandoffNotes.length}`
  ].join(", ");
}

function createReceipt(input: {
  taskId: string;
  stepId: string;
  toolName?: string;
  status: string;
  summary: string;
}): ExecutionReceipt {
  return createExecutionReceipt({
    taskId: input.taskId,
    stepId: input.stepId,
    toolName: input.toolName,
    status: input.status,
    summary: input.summary,
    eventType: "step_execution"
  });
}

export async function executePlannedStep(input: {
  state: MarketingAgentState;
  taskId: string;
  stepName: StepName;
  toolRegistry: ToolRegistry;
}): Promise<StepExecutionResult> {
  const requiresApproval = input.stepName === "request_approval";
  const step = ensureStep(input.state, input.taskId, input.stepName, requiresApproval);
  startStep(input.state, step.id);

  const task = getTaskById(input.state, input.taskId);
  const profile: DepartmentProfile = resolveDepartmentProfile(
    input.state.activeDepartmentProfile
  );

  if (!task) {
    throw new Error(`Task not found during step execution: ${input.taskId}`);
  }

  const intendedAction = classifyStepToAction(task, step, input.state);
  const boundaryEvaluation = evaluateAction(
    intendedAction,
    profile,
    input.state.activeRuntimePolicy
  );

  input.state.intendedActions.push(intendedAction);
  input.state.boundaryEvaluations.push(boundaryEvaluation);

  let summary = "";
  let status = "success";
  let approvalSession: ApprovalSession | undefined;
  let gate: ExecutionGateRecord | undefined;
  let handoff: HandoffPayload | undefined;
  let handoffContract: DepartmentHandoffContract | undefined;
  let handoffValidation: HandoffValidationResult | undefined;
  let toolResult: ToolResult | undefined;
  let toolName: string | undefined;

  if (boundaryEvaluation.decision === "approval_required") {
    const requestSummary =
      `Task: ${task.title}; action: ${intendedAction.target}; outputs: ` +
      buildOutputsSummary(input.state, input.taskId);

    approvalSession = requestApprovalSession(
      input.state,
      input.taskId,
      intendedAction.target,
      requestSummary
    );
    gate = openExecutionGate(
      input.state,
      input.taskId,
      intendedAction,
      boundaryEvaluation,
      approvalSession.id
    );
    summary = "action gated pending approval session";
    status = "gated";
    completeStep(input.state, step.id, summary);
  } else if (boundaryEvaluation.decision === "denied") {
    gate = openExecutionGate(input.state, input.taskId, intendedAction, boundaryEvaluation);
    markTaskBlocked(input.state, input.taskId);
    summary = "action denied by boundary policy";
    status = "denied";
    blockStep(input.state, step.id, summary);
  } else {
    switch (input.stepName) {
      case "define_campaign_goal":
        summary = "campaign goal defined";
        completeStep(input.state, step.id, summary);
        break;
      case "prepare_campaign_brief": {
        const brief = createCampaignBrief(task, profile);
        const messageDraft = createCampaignMessageDraft(task, brief, profile);
        const channelPlan = createChannelPlan(task, brief, profile);

        appendBrief(input.state, brief);
        appendMessageDraft(input.state, messageDraft);
        appendChannelPlan(input.state, channelPlan);

        toolResult = await input.toolRegistry.execute("file", {
          taskId: input.taskId,
          action: "write_brief",
          stepName: input.stepName,
          outputIds: [brief.id, messageDraft.id, channelPlan.id]
        });
        toolName = toolResult.toolName;
        summary = "campaign brief, message draft, and channel plan prepared";
        completeStep(input.state, step.id, summary);
        break;
      }
      case "request_approval":
        summary = "approval submission is handled by the execution gate";
        completeStep(input.state, step.id, summary);
        break;
      case "revise_campaign_outputs": {
        approvalSession = [...input.state.approvalSessions]
          .reverse()
          .find((session) => session.taskId === input.taskId);

        if (
          !approvalSession ||
          (approvalSession.status !== "revision_requested" &&
            approvalSession.status !== "rejected")
        ) {
          summary = "campaign outputs cannot be revised without revision feedback";
          status = "blocked";
          blockStep(input.state, step.id, summary);
          break;
        }

        const outputs = getTaskOutputs(input.state, input.taskId);
        const brief = outputs.briefs[0];
        const messageDraft = outputs.messageDrafts[0];
        const channelPlan = outputs.channelPlans[0];
        const feedbackNote = approvalSession.latestNote || "Revision requested";

        if (!brief || !messageDraft || !channelPlan) {
          summary = "campaign outputs cannot be revised because required outputs are missing";
          status = "blocked";
          blockStep(input.state, step.id, summary);
          break;
        }

        if (!brief.keyMessage.includes("(revised)")) {
          brief.keyMessage = `${brief.keyMessage} (revised)`;
        }

        if (!messageDraft.subjectOrHook.includes("(revised)")) {
          messageDraft.subjectOrHook = `${messageDraft.subjectOrHook} (revised)`;
        }

        channelPlan.budgetNote = `Revised after approval feedback: ${feedbackNote}`;
        brief.updatedAt = new Date().toISOString();
        messageDraft.updatedAt = new Date().toISOString();
        channelPlan.updatedAt = new Date().toISOString();

        setTaskStatus(input.state, input.taskId, "in_progress");
        summary = "campaign outputs revised based on approval feedback";
        completeStep(input.state, step.id, summary);
        break;
      }
      case "handoff_to_sales": {
        approvalSession = [...input.state.approvalSessions]
          .reverse()
          .find((session) => session.taskId === input.taskId);

        if (!approvalSession || approvalSession.status !== "approved") {
          summary = "sales handoff is blocked until the approval session is approved";
          status = "blocked";
          blockStep(input.state, step.id, summary);
          break;
        }

        const outputs = getTaskOutputs(input.state, input.taskId);
        const brief = outputs.briefs[0];
        const messageDraft = outputs.messageDrafts[0];
        const channelPlan = outputs.channelPlans[0];
        const existingHandoffNote = outputs.salesHandoffNotes[0];

        if (!brief || !messageDraft || !channelPlan) {
          summary = "sales handoff is blocked because required outputs are missing";
          status = "blocked";
          blockStep(input.state, step.id, summary);
          break;
        }

        const linkedGate = getGateByApprovalSessionId(input.state, approvalSession.id);

        if (!existingHandoffNote) {
          const handoffNote = createSalesHandoffNote(
            task,
            brief,
            messageDraft,
            channelPlan,
            profile
          );
          appendSalesHandoffNote(input.state, handoffNote);
        }

        handoffContract = createHandoffContract(
          input.state,
          buildSalesHandoffContractData(task, input.state)
        );
        handoffValidation = validateHandoffContract(handoffContract, input.state);

        if (!handoffValidation.isValid) {
          handoffContract = markContractInvalid(input.state, handoffContract.id);
          markTaskBlocked(input.state, input.taskId);
          summary = `handoff contract invalid: ${handoffValidation.reasons.join("; ")}`;
          status = "invalid";
          blockStep(input.state, step.id, summary);
          break;
        }

        handoffContract = markContractValidated(input.state, handoffContract.id);
        handoff = queueSalesHandoff(
          input.state,
          buildSalesHandoffPayload(handoffContract)
        );
        handoffContract = markContractQueued(input.state, handoffContract.id);
        completeTask(input.state, input.taskId);

        if (linkedGate && linkedGate.status === "approved") {
          gate = completeGate(input.state, linkedGate.id);
        }

        summary = "validated handoff contract queued for sales";
        completeStep(input.state, step.id, summary);
        break;
      }
      default:
        summary = "unsupported step";
        status = "blocked";
        blockStep(input.state, step.id, summary);
        break;
    }
  }

  const receipt = createReceipt({
    taskId: input.taskId,
    stepId: step.id,
    toolName,
    status,
    summary
  });

  return {
    receipt,
    intendedAction,
    boundaryEvaluation,
    gate,
    approvalSession,
    handoff,
    handoffContract,
    handoffValidation,
    toolResult
  };
}
