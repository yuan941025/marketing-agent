import type {
  ContentCalendarSummary,
  ContentDraft,
  ContentPlan,
  PostingQueueItem
} from "../agent/types";

export function buildContentCalendarSummary(
  plans: ContentPlan[],
  drafts: ContentDraft[],
  queueItems: PostingQueueItem[]
): ContentCalendarSummary {
  const primaryPlatforms = Array.from(
    new Set(queueItems.map((item) => item.platformTarget))
  );
  const topCampaignTheme = plans[0]?.campaignTheme ?? "none";

  return {
    totalPlannedItems: plans.length,
    totalQueuedItems: queueItems.length,
    totalReadyForReview: drafts.filter((item) => item.draftStatus === "ready_for_review").length,
    totalScheduledItems: queueItems.filter((item) => item.queueStatus === "scheduled").length,
    primaryPlatforms,
    topCampaignTheme
  };
}

export function buildWeeklyPostingSummary(summary: ContentCalendarSummary): string {
  return `Weekly posting: planned=${summary.totalPlannedItems}, queued=${summary.totalQueuedItems}, readyForReview=${summary.totalReadyForReview}, scheduled=${summary.totalScheduledItems}, platforms=${summary.primaryPlatforms.join(", ") || "none"}, topTheme=${summary.topCampaignTheme}.`;
}
