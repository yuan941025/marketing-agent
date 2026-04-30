import type { ContentDraft, PostingQueueItem, PostingQueuePriority } from "../agent/types";

export function enqueueContentDraft(
  draft: ContentDraft,
  input: {
    queueItemId?: string;
    scheduledLabel: string;
    queuePriority: PostingQueuePriority;
    queuedAtLabel?: string;
  }
): PostingQueueItem {
  return {
    queueItemId: input.queueItemId ?? `queue-item-${draft.contentDraftId}`,
    contentDraftId: draft.contentDraftId,
    platformTarget: draft.platformTarget,
    scheduledLabel: input.scheduledLabel,
    queuePriority: input.queuePriority,
    queueStatus: "scheduled",
    queuedAtLabel: input.queuedAtLabel ?? new Date().toISOString()
  };
}

export function buildPostingSummary(contentQueue: PostingQueueItem[]): string {
  const readyCount = contentQueue.filter(
    (item) => item.queueStatus === "scheduled" || item.queueStatus === "ready_for_publish"
  ).length;

  return `${contentQueue.length} queue item(s); ${readyCount} scheduled or ready for publish.`;
}
