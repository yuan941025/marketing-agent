import { randomUUID } from "crypto";
import {
  ActionType,
  IntendedAction,
  MarketingAgentState,
  MarketingStep,
  MarketingTask,
  StepName
} from "../agent/types";

function now(): string {
  return new Date().toISOString();
}

interface IntendedActionInput {
  taskId: string;
  stepId?: string;
  stepName: StepName;
  actionType: ActionType;
  target: string;
  description: string;
}

export function createIntendedAction(
  input: IntendedActionInput
): IntendedAction {
  return {
    id: `intended-action-${randomUUID()}`,
    taskId: input.taskId,
    stepId: input.stepId,
    stepName: input.stepName,
    actionType: input.actionType,
    target: input.target,
    description: input.description,
    createdAt: now()
  };
}

export function classifyStepToAction(
  task: MarketingTask,
  step: MarketingStep,
  _state: MarketingAgentState
): IntendedAction {
  switch (step.name) {
    case "define_campaign_goal":
      return createIntendedAction({
        taskId: task.id,
        stepId: step.id,
        stepName: step.name,
        actionType: "internal_planning",
        target: "campaign_goal",
        description: "Define campaign goal for marketing task"
      });
    case "prepare_campaign_brief":
      return createIntendedAction({
        taskId: task.id,
        stepId: step.id,
        stepName: step.name,
        actionType: "internal_content_preparation",
        target: "campaign_assets",
        description: "Prepare campaign brief, message draft, and channel plan"
      });
    case "request_approval":
      return createIntendedAction({
        taskId: task.id,
        stepId: step.id,
        stepName: step.name,
        actionType: "approval_submission",
        target: "publish_campaign",
        description: "Submit campaign outputs for approval"
      });
    case "revise_campaign_outputs":
      return createIntendedAction({
        taskId: task.id,
        stepId: step.id,
        stepName: step.name,
        actionType: "internal_revision",
        target: "campaign_assets",
        description: "Revise campaign outputs based on approval feedback"
      });
    case "handoff_to_sales":
      return createIntendedAction({
        taskId: task.id,
        stepId: step.id,
        stepName: step.name,
        actionType: "cross_department_handoff",
        target: "sales_department",
        description: "Transfer approved campaign outputs to sales"
      });
    default:
      return createIntendedAction({
        taskId: task.id,
        stepId: step.id,
        stepName: step.name,
        actionType: "unknown",
        target: "unknown_target",
        description: "Unknown step classification"
      });
  }
}
