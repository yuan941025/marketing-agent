import type { ContentItem } from "../agent/types";

export function createDemoContentItem(now: string = new Date().toISOString()): ContentItem {
  return {
    contentItemId: "content-demo-001",
    contentTopic: "Beta workspace launch proof",
    contentAngle: "Show how a small team can activate a workspace, approve a post, and capture replies.",
    platformTarget: "facebook_page",
    postDraftSummary:
      "Draft a concise launch post that introduces self-serve setup, approval-controlled publishing, and reply tracking.",
    queueStatus: "ready_for_review",
    publishPriority: "high",
    createdAtLabel: now
  };
}

export function buildPostingQueueSummary(contentQueue: ContentItem[]): string {
  const readyCount = contentQueue.filter(
    (item) => item.queueStatus === "ready_for_review" || item.queueStatus === "scheduled"
  ).length;

  return `${contentQueue.length} content item(s) in queue; ${readyCount} ready for review or scheduled.`;
}

export function buildContentCalendarSummary(contentQueue: ContentItem[]): string {
  const platforms = Array.from(new Set(contentQueue.map((item) => item.platformTarget)));

  return `Calendar covers ${platforms.join(", ") || "no platforms"} with ${contentQueue.length} planned item(s).`;
}

export function buildPublishCandidateSummary(contentItem: ContentItem): string {
  return `${contentItem.contentItemId} targets ${contentItem.platformTarget} with ${contentItem.publishPriority} priority and status ${contentItem.queueStatus}.`;
}
