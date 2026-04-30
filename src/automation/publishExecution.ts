import {
  AutoPublishRecord,
  PublishExecutionRecord
} from "../agent/types";

function nowLabel(): string {
  return new Date().toISOString();
}

export function createPublishExecution(
  autoPublish: AutoPublishRecord,
  executedAtLabel = nowLabel()
): PublishExecutionRecord {
  if (
    autoPublish.selectionStatus === "blocked" ||
    !autoPublish.contentDraftId ||
    !autoPublish.platformTarget
  ) {
    return {
      publishExecutionId: `publish-execution-blocked-${Date.now()}`,
      contentDraftId: autoPublish.contentDraftId ?? "no-draft-selected",
      platformTarget: autoPublish.platformTarget ?? "facebook_page",
      executionMode: "auto_publish_execute",
      executionStatus: "blocked",
      executionSummary:
        "Auto publish could not execute because no ready content was selected.",
      executedAtLabel
    };
  }

  return {
    publishExecutionId: `publish-execution-${autoPublish.contentDraftId}`,
    contentDraftId: autoPublish.contentDraftId,
    platformTarget: autoPublish.platformTarget,
    executionMode: "auto_publish_execute",
    executionStatus: "executed",
    executionSummary: `Auto publish moved ${autoPublish.contentDraftId} to ${autoPublish.platformTarget} execution.`,
    executedAtLabel
  };
}
