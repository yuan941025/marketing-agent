import {
  AutoPublishRecord,
  MarketingPlatformTarget,
  PostingQueueItem
} from "../agent/types";

function nowLabel(): string {
  return new Date().toISOString();
}

export function selectAutoPublishCandidate(
  contentQueue: PostingQueueItem[],
  selectedAtLabel = nowLabel()
): AutoPublishRecord {
  const candidate = contentQueue.find(
    (item) => item.queueStatus === "ready_for_publish"
  ) ?? contentQueue.find((item) => item.queueStatus === "scheduled");

  if (!candidate) {
    return {
      autoPublishId: `auto-publish-blocked-${Date.now()}`,
      selectedQueueItemId: null,
      contentDraftId: null,
      platformTarget: null,
      selectionStatus: "blocked",
      selectionReason:
        "No ready_for_publish or scheduled content queue item is available.",
      selectedAtLabel
    };
  }

  return {
    autoPublishId: `auto-publish-${candidate.queueItemId}`,
    selectedQueueItemId: candidate.queueItemId,
    contentDraftId: candidate.contentDraftId,
    platformTarget: candidate.platformTarget as MarketingPlatformTarget,
    selectionStatus: "selected",
    selectionReason:
      candidate.queueStatus === "ready_for_publish"
        ? "Ready queue item selected for auto publish."
        : "Scheduled queue item selected for auto publish.",
    selectedAtLabel
  };
}

export function buildAutoPublishSummary(autoPublish: AutoPublishRecord): string {
  if (autoPublish.selectionStatus === "blocked") {
    return `Auto publish blocked: ${autoPublish.selectionReason}`;
  }

  return `Auto publish selected draft ${autoPublish.contentDraftId} for ${autoPublish.platformTarget}; queue item ${autoPublish.selectedQueueItemId} can move without manual handoff.`;
}
