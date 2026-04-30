import type {
  ContentCTA,
  ContentDraft,
  ContentPlan,
  MarketingPlatformTarget
} from "../agent/types";
import { createContentDraftDirection } from "../outputs/outputBuilder";

export function createContentDraftFromPlan(
  plan: ContentPlan,
  cta: ContentCTA,
  platformTarget: MarketingPlatformTarget,
  now: string = new Date().toISOString()
): ContentDraft {
  const direction = createContentDraftDirection(plan, platformTarget, cta);

  return {
    contentDraftId: `content-draft-${plan.contentPlanId}-${platformTarget}`,
    contentPlanId: plan.contentPlanId,
    ctaId: cta.ctaId,
    headline: direction.headline,
    hookLine: direction.hookLine,
    bodySummary: direction.bodySummary,
    callToAction: direction.callToAction,
    visualDirection: direction.visualDirection,
    platformTarget,
    draftStatus: "ready_for_review",
    createdAtLabel: now
  };
}

export function buildContentDraftSummary(draft: ContentDraft): string {
  return `${draft.contentDraftId}: ${draft.headline}; platform=${draft.platformTarget}; status=${draft.draftStatus}; CTA=${draft.callToAction}`;
}
