import type { ContentDraft, PostingQueueItem, PublishCandidate } from "../agent/types";

export function buildPublishCandidate(
  draft: ContentDraft,
  queueItem: PostingQueueItem,
  now: string = new Date().toISOString()
): PublishCandidate {
  const hasCopy = Boolean(draft.headline && draft.hookLine && draft.bodySummary && draft.callToAction);
  const isScheduled = queueItem.queueStatus === "scheduled" || queueItem.queueStatus === "ready_for_publish";

  return {
    publishCandidateId: `publish-candidate-${draft.contentDraftId}`,
    contentDraftId: draft.contentDraftId,
    platformTarget: draft.platformTarget,
    publishReadiness: hasCopy && isScheduled ? "review_needed" : "not_ready",
    publishReasonSummary: hasCopy
      ? "Draft has headline, hook, body summary, CTA, and scheduled queue placement."
      : "Draft is missing required copy before publish review.",
    approvalHint: hasCopy && isScheduled ? "ready_for_approval" : "blocked_by_missing_copy",
    createdAtLabel: now
  };
}

export function buildPublishCandidateSummary(candidate: PublishCandidate): string {
  return `${candidate.publishCandidateId}: readiness=${candidate.publishReadiness}; approvalHint=${candidate.approvalHint}; platform=${candidate.platformTarget}.`;
}
