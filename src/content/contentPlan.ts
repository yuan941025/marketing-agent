import type { ContentGoal, ContentPlan, MarketingPlatformTarget } from "../agent/types";

export function createContentPlan(input: {
  contentPlanId: string;
  campaignTheme: string;
  audienceIntent: string;
  contentGoal: ContentGoal;
  primaryMessage: string;
  platformTargets: MarketingPlatformTarget[];
  suggestedContentAngles: string[];
  plannedAtLabel?: string;
}): ContentPlan {
  return {
    ...input,
    plannedAtLabel: input.plannedAtLabel ?? new Date().toISOString()
  };
}

export function createDemoContentPlan(now: string = new Date().toISOString()): ContentPlan {
  return createContentPlan({
    contentPlanId: "content-plan-marketing-001",
    campaignTheme: "Limited drop inquiry push",
    audienceIntent: "People who saw the new arrivals and need a quick reason to ask about stock.",
    contentGoal: "inquiry_generation",
    primaryMessage:
      "New arrivals are available in limited quantities; message us now for size and stock confirmation.",
    platformTargets: ["facebook_page", "instagram_business", "email"],
    suggestedContentAngles: [
      "Limited-time outfit highlight",
      "Popular size availability reminder",
      "Fast stock inquiry call-to-action"
    ],
    plannedAtLabel: now
  });
}

export function buildContentPlanSummary(plan: ContentPlan): string {
  return `${plan.contentPlanId}: ${plan.campaignTheme}; goal=${plan.contentGoal}; platforms=${plan.platformTargets.join(", ")}.`;
}
