import type {
  ContentCTA,
  ContentPlan,
  MarketingReadinessSummary,
  ContentDraft,
  PostingQueueItem,
  PublishCandidate
} from "../agent/types";

export function createDemoContentCTA(
  plan: ContentPlan,
  now: string = new Date().toISOString()
): ContentCTA {
  return {
    ctaId: `cta-${plan.contentPlanId}-inquiry`,
    ctaType: "dm_prompt",
    ctaText: "DM us the keyword STOCK to check your size today",
    ctaIntent: "start_inquiry",
    destinationHint: "facebook_page_inbox",
    createdAtLabel: now
  };
}

export function buildCTASummary(cta: ContentCTA): string {
  return `${cta.ctaId}: type=${cta.ctaType}; intent=${cta.ctaIntent}; destination=${cta.destinationHint}; text=${cta.ctaText}`;
}

export function buildMarketingReadinessSummary(input: {
  plan: ContentPlan;
  cta: ContentCTA;
  draft: ContentDraft;
  queueItem: PostingQueueItem;
  publishCandidate: PublishCandidate;
  generatedAtLabel?: string;
}): MarketingReadinessSummary {
  const contentPlanningReady = Boolean(input.plan.contentPlanId);
  const ctaReady = Boolean(input.cta.ctaText && input.cta.ctaIntent === "start_inquiry");
  const draftingReady = Boolean(input.draft.callToAction && input.draft.bodySummary);
  const postingQueueReady =
    input.queueItem.queueStatus === "scheduled" ||
    input.queueItem.queueStatus === "ready_for_publish";
  const calendarReady = Boolean(input.plan.platformTargets.length);
  const publishCandidateReady =
    input.publishCandidate.publishReadiness === "review_needed" ||
    input.publishCandidate.publishReadiness === "ready_for_publish";
  const inquiryGenerationReady =
    input.plan.contentGoal === "inquiry_generation" && ctaReady && publishCandidateReady;

  return {
    contentPlanningReady,
    ctaReady,
    draftingReady,
    postingQueueReady,
    calendarReady,
    publishCandidateReady,
    inquiryGenerationReady,
    generatedAtLabel: input.generatedAtLabel ?? new Date().toISOString(),
    summaryLine: `Marketing readiness: planning=${contentPlanningReady}, CTA=${ctaReady}, draft=${draftingReady}, queue=${postingQueueReady}, calendar=${calendarReady}, publishCandidate=${publishCandidateReady}, inquiryGeneration=${inquiryGenerationReady}.`
  };
}
