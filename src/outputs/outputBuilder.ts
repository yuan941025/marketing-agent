import { randomUUID } from "crypto";
import {
  CampaignBrief,
  CampaignMessageDraft,
  ChannelPlan,
  ContentCTA,
  ContentPlan,
  DepartmentProfile,
  MarketingPlatformTarget,
  MarketingTask,
  SalesHandoffNote
} from "../agent/types";
import { resolveDepartmentProfile } from "../agent/departmentProfile";

function now(): string {
  return new Date().toISOString();
}

function buildCampaignDefaults(
  task: MarketingTask,
  profile?: DepartmentProfile | null
) {
  const activeProfile = resolveDepartmentProfile(profile);
  const briefTitlePrefix = activeProfile.outputPreset.briefTitlePrefix;
  const defaultChannels = activeProfile.outputPreset.defaultChannels;
  const defaultCallToAction = activeProfile.outputPreset.defaultCallToAction;
  const taskTitle = task.title.trim();
  const taskGoal = task.goal.trim();

  if (taskTitle === "Launch Q2 Product Campaign") {
    return {
      briefTitle: `${briefTitlePrefix} Q2 Product Campaign Brief`,
      campaignGoal: taskGoal || "Generate qualified leads for the Q2 product launch",
      targetAudience: "Small business owners",
      keyMessage: "Save time with an AI-powered workflow",
      callToAction: defaultCallToAction,
      messageTitle: `${taskTitle} Email Draft`,
      subjectOrHook: `${taskTitle} ready to launch`,
      body:
        `This marketing draft introduces ${taskTitle} and highlights how AI-powered workflows reduce manual work for lean teams. Primary goal: ${taskGoal || "Generate qualified leads for the Q2 product launch"}.`,
      messageCallToAction: defaultCallToAction,
      channels: defaultChannels,
      postingSequence: [
        "email_announce",
        "facebook_teaser",
        "landing_page_conversion"
      ],
      budgetNote: "Mock budget pending approval",
      salesSummary:
        `Marketing completed the minimum ${taskTitle} package and it is ready for sales follow-up.`,
      recommendedSalesAction: "Contact interested leads and schedule demos",
      leadAngle: "Efficiency / automation / reduced manual workload"
    };
  }

  return {
    briefTitle: `${briefTitlePrefix} ${taskTitle} Brief`,
    campaignGoal: taskGoal,
    targetAudience: "Qualified buyers",
    keyMessage: "A focused campaign message is ready for follow-up.",
    callToAction: defaultCallToAction,
    messageTitle: `${taskTitle} Message Draft`,
    subjectOrHook: `${taskTitle} campaign ready for review`,
    body: `This is a mock marketing draft created from the active task. Goal: ${taskGoal || "review campaign objective"}.`,
    messageCallToAction: defaultCallToAction,
    channels: defaultChannels,
    postingSequence: defaultChannels.map((channel) => `${channel}_announce`),
    budgetNote: "Mock budget pending approval",
    salesSummary: `Marketing completed a basic ${taskTitle} campaign package for sales follow-up.`,
    recommendedSalesAction: "Review the campaign context and contact interested leads",
    leadAngle: "Clear problem framing and simplified next steps"
  };
}

export function createCampaignBrief(
  task: MarketingTask,
  profile?: DepartmentProfile | null
): CampaignBrief {
  const timestamp = now();
  const defaults = buildCampaignDefaults(task, profile);

  return {
    id: `brief-${randomUUID()}`,
    taskId: task.id,
    title: defaults.briefTitle,
    campaignGoal: defaults.campaignGoal,
    targetAudience: defaults.targetAudience,
    keyMessage: defaults.keyMessage,
    callToAction: defaults.callToAction,
    status: "ready",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function createCampaignMessageDraft(
  task: MarketingTask,
  brief: CampaignBrief,
  profile?: DepartmentProfile | null
): CampaignMessageDraft {
  const timestamp = now();
  const defaults = buildCampaignDefaults(task, profile);

  return {
    id: `message-${randomUUID()}`,
    taskId: task.id,
    title: defaults.messageTitle,
    channel: "email",
    subjectOrHook: defaults.subjectOrHook,
    body: `${defaults.body} Key message: ${brief.keyMessage}`,
    callToAction: defaults.messageCallToAction,
    status: "ready",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function createChannelPlan(
  task: MarketingTask,
  _brief: CampaignBrief,
  profile?: DepartmentProfile | null
): ChannelPlan {
  const timestamp = now();
  const defaults = buildCampaignDefaults(task, profile);

  return {
    id: `channel-plan-${randomUUID()}`,
    taskId: task.id,
    channels: defaults.channels,
    postingSequence: defaults.postingSequence,
    budgetNote: defaults.budgetNote,
    ownerDepartment: "marketing",
    status: "ready",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function createSalesHandoffNote(
  task: MarketingTask,
  brief: CampaignBrief,
  messageDraft: CampaignMessageDraft,
  channelPlan: ChannelPlan,
  profile?: DepartmentProfile | null
): SalesHandoffNote {
  const timestamp = now();
  const defaults = buildCampaignDefaults(task, profile);

  return {
    id: `sales-note-${randomUUID()}`,
    taskId: task.id,
    summary: defaults.salesSummary,
    targetAudience: brief.targetAudience,
    recommendedSalesAction: defaults.recommendedSalesAction,
    leadAngle: defaults.leadAngle,
    attachedOutputIds: [brief.id, messageDraft.id, channelPlan.id],
    status: "ready",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function createContentDraftDirection(
  plan: ContentPlan,
  platformTarget: MarketingPlatformTarget,
  cta?: ContentCTA
): {
  headline: string;
  hookLine: string;
  bodySummary: string;
  callToAction: string;
  visualDirection: string;
} {
  const platformTone =
    platformTarget === "email"
      ? "direct inbox note"
      : platformTarget === "instagram_business"
        ? "visual product teaser"
        : "social feed post";

  return {
    headline: "Limited stock is moving fast",
    hookLine: "See the new arrivals before the popular sizes are gone.",
    bodySummary:
      `${plan.primaryMessage} Focus the copy on quick stock questions, simple outfit value, and a low-friction message CTA for ${platformTone}.`,
    callToAction: cta?.ctaText ?? "Message us to check size and stock today",
    visualDirection:
      "Use a clean product image, one highlighted outfit detail, and a short availability label."
  };
}
