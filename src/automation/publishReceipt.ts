import {
  PublishExecutionRecord,
  PublishReceipt
} from "../agent/types";

function nowLabel(): string {
  return new Date().toISOString();
}

export function createPublishReceipt(
  execution: PublishExecutionRecord,
  recordedAtLabel = nowLabel()
): PublishReceipt {
  const executed = execution.executionStatus === "executed";

  return {
    publishReceiptId: `publish-receipt-${execution.publishExecutionId}`,
    publishExecutionId: execution.publishExecutionId,
    receiptStatus: executed ? "delivered_to_frontline" : "blocked",
    receiptSummary: executed
      ? `Publish receipt recorded for ${execution.contentDraftId} on ${execution.platformTarget}.`
      : `Publish receipt records blocked execution for ${execution.contentDraftId}.`,
    recordedAtLabel
  };
}
