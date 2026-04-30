import { promises as fs } from "fs";
import path from "path";
import { buildCapabilityManifest } from "../agent/capabilityManifest";
import { buildCloneReadinessContract } from "../agent/cloneReadiness";
import { getMarketingAgentTemplateContract } from "../agent/agentTemplate";
import { buildReleaseContract } from "../agent/releaseContract";
import { buildAutoPublishSummary } from "../automation/autoPublisher";
import type {
  AutoPublishRecord,
  ContentCalendarSummary,
  ContentCTA,
  ContentDraft,
  ContentPlan,
  MarketingAgentState,
  MarketingPlatformTarget,
  MarketingReadinessSummary,
  PostingQueueItem,
  PublishCandidate,
  PublishExecutionRecord,
  PublishReceipt
} from "../agent/types";
import { buildContentCalendarSummary } from "../content/contentCalendar";
import { buildMarketingReadinessSummary } from "../content/contentCTA";
import { buildPostingSummary } from "../content/contentQueue";
import { buildPublishCandidate } from "../content/publishCandidate";
import { createEmptyOutputBundle } from "../outputs/outputStore";
import { createDefaultToolAdapterRegistry } from "../tools/toolAdapterRegistry";

const packageRootPath = path.resolve(__dirname, "..", "..");
const defaultRuntimeDataPath = path.resolve(packageRootPath, "dist", "runtime");
const statePathOverride = (
  process.env.LOBSTER_SUPERVISOR_RUNTIME_STATE_JSON_PATH ??
  process.env.LOBSTER_SUPERVISOR_RUNTIME_STATE_PATH ??
  process.env.LOBSTER_SUPERVISOR_STATE_PATH ??
  process.env.LOBSTER_RUNTIME_STATE_PATH ??
  process.env.LOBSTER_STATE_PATH ??
  process.env.MARKETING_AGENT_STATE_PATH ??
  ""
).trim();
const stateFilePath = statePathOverride
  ? path.isAbsolute(statePathOverride)
    ? statePathOverride
    : path.resolve(packageRootPath, statePathOverride)
  : path.resolve(defaultRuntimeDataPath, "state.json");
const runtimeDataPath = path.dirname(stateFilePath);
const marketingTemplateVersion = getMarketingAgentTemplateContract().version;
const defaultToolAdapters = createDefaultToolAdapterRegistry().listAdapters();

const marketingPlatformTargets = new Set<MarketingPlatformTarget>([
  "facebook_page",
  "instagram_business",
  "email"
]);

const contentGoalValues = new Set<ContentPlan["contentGoal"]>([
  "awareness",
  "inquiry_generation",
  "engagement",
  "promotion"
]);

const contentCTATypeValues = new Set<ContentCTA["ctaType"]>([
  "comment_prompt",
  "dm_prompt",
  "inquiry_prompt",
  "limited_offer_prompt"
]);

const contentCTAIntentValues = new Set<ContentCTA["ctaIntent"]>([
  "ask_question",
  "start_inquiry",
  "claim_offer",
  "drive_engagement"
]);

const contentDraftStatusValues = new Set<ContentDraft["draftStatus"]>([
  "drafted",
  "ready_for_review",
  "queued",
  "scheduled"
]);

const postingQueuePriorityValues = new Set<PostingQueueItem["queuePriority"]>([
  "low",
  "normal",
  "high"
]);

const postingQueueStatusValues = new Set<PostingQueueItem["queueStatus"]>([
  "queued",
  "scheduled",
  "ready_for_publish",
  "blocked"
]);

const publishReadinessValues = new Set<PublishCandidate["publishReadiness"]>([
  "not_ready",
  "review_needed",
  "ready_for_publish"
]);

const approvalHintValues = new Set<PublishCandidate["approvalHint"]>([
  "manual_review_recommended",
  "ready_for_approval",
  "blocked_by_missing_copy"
]);

const autoPublishSelectionStatusValues = new Set<AutoPublishRecord["selectionStatus"]>([
  "selected",
  "blocked"
]);

const publishExecutionModeValues = new Set<PublishExecutionRecord["executionMode"]>([
  "auto_publish_execute"
]);

const publishExecutionStatusValues = new Set<PublishExecutionRecord["executionStatus"]>([
  "prepared",
  "executed",
  "blocked"
]);

const publishReceiptStatusValues = new Set<PublishReceipt["receiptStatus"]>([
  "recorded",
  "delivered_to_frontline",
  "blocked"
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function getOptionalNonEmptyString(value: unknown): string | undefined {
  return isNonEmptyString(value) ? value : undefined;
}

function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return error !== null && typeof error === "object" && "code" in error;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

function isMarketingPlatformTarget(value: unknown): value is MarketingPlatformTarget {
  return typeof value === "string" && marketingPlatformTargets.has(value as MarketingPlatformTarget);
}

function isNullableMarketingPlatformTarget(
  value: unknown
): value is MarketingPlatformTarget | null {
  return value === null || isMarketingPlatformTarget(value);
}

function isNonEmptyStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString);
}

function normalizeValidatedArray<T>(
  value: unknown,
  guard: (candidate: unknown) => candidate is T
): T[] {
  return Array.isArray(value) ? value.filter(guard) : [];
}

function getLastValidatedItem<T>(items: T[]): T | null {
  return items.length > 0 ? items[items.length - 1] : null;
}

function isContentPlan(value: unknown): value is ContentPlan {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.contentPlanId) &&
    isNonEmptyString(value.campaignTheme) &&
    isNonEmptyString(value.audienceIntent) &&
    typeof value.contentGoal === "string" &&
    contentGoalValues.has(value.contentGoal as ContentPlan["contentGoal"]) &&
    isNonEmptyString(value.primaryMessage) &&
    Array.isArray(value.platformTargets) &&
    value.platformTargets.length > 0 &&
    value.platformTargets.every(isMarketingPlatformTarget) &&
    isNonEmptyStringArray(value.suggestedContentAngles) &&
    isNonEmptyString(value.plannedAtLabel)
  );
}

function isContentCTA(value: unknown): value is ContentCTA {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.ctaId) &&
    typeof value.ctaType === "string" &&
    contentCTATypeValues.has(value.ctaType as ContentCTA["ctaType"]) &&
    isNonEmptyString(value.ctaText) &&
    typeof value.ctaIntent === "string" &&
    contentCTAIntentValues.has(value.ctaIntent as ContentCTA["ctaIntent"]) &&
    isNonEmptyString(value.destinationHint) &&
    isNonEmptyString(value.createdAtLabel)
  );
}

function isContentDraft(value: unknown): value is ContentDraft {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.contentDraftId) &&
    isNonEmptyString(value.contentPlanId) &&
    isNonEmptyString(value.ctaId) &&
    isNonEmptyString(value.headline) &&
    isNonEmptyString(value.hookLine) &&
    isNonEmptyString(value.bodySummary) &&
    isNonEmptyString(value.callToAction) &&
    isNonEmptyString(value.visualDirection) &&
    isMarketingPlatformTarget(value.platformTarget) &&
    typeof value.draftStatus === "string" &&
    contentDraftStatusValues.has(value.draftStatus as ContentDraft["draftStatus"]) &&
    isNonEmptyString(value.createdAtLabel)
  );
}

function isPostingQueueItem(value: unknown): value is PostingQueueItem {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.queueItemId) &&
    isNonEmptyString(value.contentDraftId) &&
    isMarketingPlatformTarget(value.platformTarget) &&
    isNonEmptyString(value.scheduledLabel) &&
    typeof value.queuePriority === "string" &&
    postingQueuePriorityValues.has(value.queuePriority as PostingQueueItem["queuePriority"]) &&
    typeof value.queueStatus === "string" &&
    postingQueueStatusValues.has(value.queueStatus as PostingQueueItem["queueStatus"]) &&
    isNonEmptyString(value.queuedAtLabel)
  );
}

function isContentCalendarSummary(value: unknown): value is ContentCalendarSummary {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonNegativeInteger(value.totalPlannedItems) &&
    isNonNegativeInteger(value.totalQueuedItems) &&
    isNonNegativeInteger(value.totalReadyForReview) &&
    isNonNegativeInteger(value.totalScheduledItems) &&
    Array.isArray(value.primaryPlatforms) &&
    value.primaryPlatforms.length > 0 &&
    value.primaryPlatforms.every(isMarketingPlatformTarget) &&
    isNonEmptyString(value.topCampaignTheme)
  );
}

function isPublishCandidate(value: unknown): value is PublishCandidate {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.publishCandidateId) &&
    isNonEmptyString(value.contentDraftId) &&
    isMarketingPlatformTarget(value.platformTarget) &&
    typeof value.publishReadiness === "string" &&
    publishReadinessValues.has(value.publishReadiness as PublishCandidate["publishReadiness"]) &&
    isNonEmptyString(value.publishReasonSummary) &&
    typeof value.approvalHint === "string" &&
    approvalHintValues.has(value.approvalHint as PublishCandidate["approvalHint"]) &&
    isNonEmptyString(value.createdAtLabel)
  );
}

function isAutoPublishRecord(value: unknown): value is AutoPublishRecord {
  if (!isRecord(value)) {
    return false;
  }

  const hasSelectedTargets =
    isNonEmptyString(value.selectedQueueItemId) &&
    isNonEmptyString(value.contentDraftId) &&
    isMarketingPlatformTarget(value.platformTarget);
  const hasBlockedTargets =
    value.selectedQueueItemId === null &&
    value.contentDraftId === null &&
    value.platformTarget === null;

  return (
    isNonEmptyString(value.autoPublishId) &&
    isNullableMarketingPlatformTarget(value.platformTarget) &&
    typeof value.selectionStatus === "string" &&
    autoPublishSelectionStatusValues.has(
      value.selectionStatus as AutoPublishRecord["selectionStatus"]
    ) &&
    isNonEmptyString(value.selectionReason) &&
    isNonEmptyString(value.selectedAtLabel) &&
    ((value.selectionStatus === "selected" && hasSelectedTargets) ||
      (value.selectionStatus === "blocked" && hasBlockedTargets))
  );
}

function isPublishExecutionRecord(value: unknown): value is PublishExecutionRecord {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.publishExecutionId) &&
    isNonEmptyString(value.contentDraftId) &&
    isMarketingPlatformTarget(value.platformTarget) &&
    typeof value.executionMode === "string" &&
    publishExecutionModeValues.has(
      value.executionMode as PublishExecutionRecord["executionMode"]
    ) &&
    typeof value.executionStatus === "string" &&
    publishExecutionStatusValues.has(
      value.executionStatus as PublishExecutionRecord["executionStatus"]
    ) &&
    isNonEmptyString(value.executionSummary) &&
    isNonEmptyString(value.executedAtLabel)
  );
}

function isPublishReceipt(value: unknown): value is PublishReceipt {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.publishReceiptId) &&
    isNonEmptyString(value.publishExecutionId) &&
    typeof value.receiptStatus === "string" &&
    publishReceiptStatusValues.has(value.receiptStatus as PublishReceipt["receiptStatus"]) &&
    isNonEmptyString(value.receiptSummary) &&
    isNonEmptyString(value.recordedAtLabel)
  );
}

function isMarketingReadinessSummary(value: unknown): value is MarketingReadinessSummary {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isBoolean(value.contentPlanningReady) &&
    isBoolean(value.ctaReady) &&
    isBoolean(value.draftingReady) &&
    isBoolean(value.postingQueueReady) &&
    isBoolean(value.calendarReady) &&
    isBoolean(value.publishCandidateReady) &&
    isBoolean(value.inquiryGenerationReady) &&
    isNonEmptyString(value.generatedAtLabel) &&
    isNonEmptyString(value.summaryLine)
  );
}

export function createDefaultState(): MarketingAgentState {
  return {
    agentId: "marketing-agent-v1",
    department: "marketing",
    tasks: [],
    taskQueue: [],
    activeTaskId: null,
    queueCursor: 0,
    steps: [],
    intendedActions: [],
    boundaryEvaluations: [],
    executionGates: [],
    approvals: [],
    approvalSessions: [],
    approvalHistory: [],
    receipts: [],
    outputs: createEmptyOutputBundle(),
    handoffContracts: [],
    handoffValidations: [],
    currentCycleId: null,
    operatingCycles: [],
    cycleSnapshots: [],
    templateComplianceReports: [],
    bootstrapConfig: null,
    bootstrapHistory: [],
    activeDepartmentProfile: null,
    activeRuntimePolicy: null,
    lastRuntimePolicySummary: null,
    supervisorCommands: [],
    supervisorCommandDecisions: [],
    supervisorCommandReceipts: [],
    interAgentIntakeContracts: [],
    interAgentIntakeDecisions: [],
    interAgentIntakeReceipts: [],
    toolAdapterExecutions: [],
    lastCapabilityManifest: null,
    lastCloneReadinessReport: null,
    lastReleaseContract: null,
    currentTask: null,
    lastCompletedStep: null,
    nextSuggestedStep: null,
    pendingApprovals: [],
    handoffQueue: [],
    contentPlanHistory: [],
    contentCTAHistory: [],
    contentDraftHistory: [],
    contentQueue: [],
    autoPublishHistory: [],
    publishExecutionHistory: [],
    publishReceiptHistory: [],
    lastContentPlan: null,
    lastContentDraft: null,
    lastPostingSummary: null,
    lastContentCalendarSummary: null,
    lastPublishCandidateSummary: null,
    lastMarketingReadinessSummary: null,
    lastAutoPublishSummary: null,
    updatedAt: new Date(0).toISOString()
  };
}

function normalizeState(raw: unknown): MarketingAgentState {
  const state = (raw ?? {}) as Partial<MarketingAgentState> & Record<string, unknown>;
  const defaults = createDefaultState();
  const outputs =
    state.outputs && typeof state.outputs === "object"
      ? (state.outputs as Partial<MarketingAgentState["outputs"]>)
      : {};
  const contentPlanHistory = normalizeValidatedArray(state.contentPlanHistory, isContentPlan);
  const contentCTAHistory = normalizeValidatedArray(state.contentCTAHistory, isContentCTA);
  const contentDraftHistory = normalizeValidatedArray(state.contentDraftHistory, isContentDraft);
  const contentQueue = normalizeValidatedArray(state.contentQueue, isPostingQueueItem);
  const autoPublishHistory = normalizeValidatedArray(
    state.autoPublishHistory,
    isAutoPublishRecord
  );
  const publishExecutionHistory = normalizeValidatedArray(
    state.publishExecutionHistory,
    isPublishExecutionRecord
  );
  const publishReceiptHistory = normalizeValidatedArray(
    state.publishReceiptHistory,
    isPublishReceipt
  );
  const latestValidatedContentPlan = getLastValidatedItem(contentPlanHistory);
  const latestValidatedContentCTA = getLastValidatedItem(contentCTAHistory);
  const latestValidatedContentDraft = getLastValidatedItem(contentDraftHistory);
  const latestValidatedQueueItem = getLastValidatedItem(contentQueue);
  const latestValidatedAutoPublish = getLastValidatedItem(autoPublishHistory);
  const lastContentPlan = isContentPlan(state.lastContentPlan)
    ? state.lastContentPlan
    : latestValidatedContentPlan ?? defaults.lastContentPlan;
  const lastContentDraft = isContentDraft(state.lastContentDraft)
    ? state.lastContentDraft
    : latestValidatedContentDraft ?? defaults.lastContentDraft;
  const latestQueueItemForDraft =
    lastContentDraft === null
      ? latestValidatedQueueItem
      : [...contentQueue].reverse().find(
          (item) => item.contentDraftId === lastContentDraft.contentDraftId
        ) ?? latestValidatedQueueItem;
  const derivedContentCalendarSummary =
    contentQueue.length > 0
      ? buildContentCalendarSummary(contentPlanHistory, contentDraftHistory, contentQueue)
      : null;
  const lastContentCalendarSummary = isContentCalendarSummary(state.lastContentCalendarSummary)
    ? state.lastContentCalendarSummary
    : derivedContentCalendarSummary && isContentCalendarSummary(derivedContentCalendarSummary)
      ? derivedContentCalendarSummary
      : defaults.lastContentCalendarSummary;
  const derivedPublishCandidate =
    lastContentDraft && latestQueueItemForDraft
      ? buildPublishCandidate(
          lastContentDraft,
          latestQueueItemForDraft,
          latestQueueItemForDraft.queuedAtLabel
        )
      : null;
  const lastPublishCandidateSummary = isPublishCandidate(state.lastPublishCandidateSummary)
    ? state.lastPublishCandidateSummary
    : derivedPublishCandidate && isPublishCandidate(derivedPublishCandidate)
      ? derivedPublishCandidate
      : defaults.lastPublishCandidateSummary;
  const derivedMarketingReadinessSummary =
    lastContentPlan &&
    latestValidatedContentCTA &&
    lastContentDraft &&
    latestQueueItemForDraft &&
    lastPublishCandidateSummary
      ? buildMarketingReadinessSummary({
          plan: lastContentPlan,
          cta: latestValidatedContentCTA,
          draft: lastContentDraft,
          queueItem: latestQueueItemForDraft,
          publishCandidate: lastPublishCandidateSummary,
          generatedAtLabel: lastPublishCandidateSummary.createdAtLabel
        })
      : null;
  const lastMarketingReadinessSummary =
    isMarketingReadinessSummary(state.lastMarketingReadinessSummary)
      ? state.lastMarketingReadinessSummary
      : derivedMarketingReadinessSummary &&
          isMarketingReadinessSummary(derivedMarketingReadinessSummary)
        ? derivedMarketingReadinessSummary
        : defaults.lastMarketingReadinessSummary;
  const lastPostingSummary = isNonEmptyString(state.lastPostingSummary)
    ? state.lastPostingSummary
    : contentQueue.length > 0
      ? buildPostingSummary(contentQueue)
      : defaults.lastPostingSummary;
  const lastAutoPublishSummary = isNonEmptyString(state.lastAutoPublishSummary)
    ? state.lastAutoPublishSummary
    : latestValidatedAutoPublish
      ? buildAutoPublishSummary(latestValidatedAutoPublish)
      : defaults.lastAutoPublishSummary;
  const normalizedState: MarketingAgentState = {
    agentId: typeof state.agentId === "string" ? state.agentId : defaults.agentId,
    department: state.department === "marketing" ? "marketing" : defaults.department,
    tasks: Array.isArray(state.tasks) ? state.tasks : defaults.tasks,
    taskQueue: Array.isArray(state.taskQueue) ? state.taskQueue : defaults.taskQueue,
    activeTaskId: typeof state.activeTaskId === "string" ? state.activeTaskId : null,
    queueCursor: typeof state.queueCursor === "number" ? state.queueCursor : defaults.queueCursor,
    steps: Array.isArray(state.steps) ? state.steps : defaults.steps,
    intendedActions: Array.isArray(state.intendedActions)
      ? state.intendedActions
      : defaults.intendedActions,
    boundaryEvaluations: Array.isArray(state.boundaryEvaluations)
      ? state.boundaryEvaluations
      : defaults.boundaryEvaluations,
    executionGates: Array.isArray(state.executionGates)
      ? state.executionGates
      : defaults.executionGates,
    approvals: Array.isArray(state.approvals) ? state.approvals : defaults.approvals,
    approvalSessions: Array.isArray(state.approvalSessions)
      ? state.approvalSessions
      : defaults.approvalSessions,
    approvalHistory: Array.isArray(state.approvalHistory)
      ? state.approvalHistory
      : defaults.approvalHistory,
    receipts: Array.isArray(state.receipts) ? state.receipts : defaults.receipts,
    outputs: {
      briefs: Array.isArray(outputs.briefs) ? outputs.briefs : defaults.outputs.briefs,
      messageDrafts: Array.isArray(outputs.messageDrafts)
        ? outputs.messageDrafts
        : defaults.outputs.messageDrafts,
      channelPlans: Array.isArray(outputs.channelPlans)
        ? outputs.channelPlans
        : defaults.outputs.channelPlans,
      salesHandoffNotes: Array.isArray(outputs.salesHandoffNotes)
        ? outputs.salesHandoffNotes
        : defaults.outputs.salesHandoffNotes
    },
    handoffContracts: Array.isArray(state.handoffContracts)
      ? state.handoffContracts
      : defaults.handoffContracts,
    handoffValidations: Array.isArray(state.handoffValidations)
      ? state.handoffValidations
      : defaults.handoffValidations,
    currentCycleId: typeof state.currentCycleId === "string" ? state.currentCycleId : null,
    operatingCycles: Array.isArray(state.operatingCycles)
      ? state.operatingCycles
      : defaults.operatingCycles,
    cycleSnapshots: Array.isArray(state.cycleSnapshots)
      ? state.cycleSnapshots
      : defaults.cycleSnapshots,
    templateComplianceReports: Array.isArray(state.templateComplianceReports)
      ? state.templateComplianceReports
      : defaults.templateComplianceReports,
    bootstrapConfig:
      state.bootstrapConfig && typeof state.bootstrapConfig === "object"
        ? state.bootstrapConfig
        : defaults.bootstrapConfig,
    bootstrapHistory: Array.isArray(state.bootstrapHistory)
      ? state.bootstrapHistory
      : defaults.bootstrapHistory,
    activeDepartmentProfile:
      state.activeDepartmentProfile && typeof state.activeDepartmentProfile === "object"
        ? state.activeDepartmentProfile
        : defaults.activeDepartmentProfile,
    activeRuntimePolicy:
      state.activeRuntimePolicy && typeof state.activeRuntimePolicy === "object"
        ? state.activeRuntimePolicy
        : defaults.activeRuntimePolicy,
    lastRuntimePolicySummary:
      state.lastRuntimePolicySummary &&
      typeof state.lastRuntimePolicySummary === "object"
        ? state.lastRuntimePolicySummary
        : defaults.lastRuntimePolicySummary,
    supervisorCommands: Array.isArray(state.supervisorCommands)
      ? state.supervisorCommands
      : defaults.supervisorCommands,
    supervisorCommandDecisions: Array.isArray(state.supervisorCommandDecisions)
      ? state.supervisorCommandDecisions
      : defaults.supervisorCommandDecisions,
    supervisorCommandReceipts: Array.isArray(state.supervisorCommandReceipts)
      ? state.supervisorCommandReceipts
      : defaults.supervisorCommandReceipts,
    interAgentIntakeContracts: Array.isArray(state.interAgentIntakeContracts)
      ? state.interAgentIntakeContracts
      : defaults.interAgentIntakeContracts,
    interAgentIntakeDecisions: Array.isArray(state.interAgentIntakeDecisions)
      ? state.interAgentIntakeDecisions
      : defaults.interAgentIntakeDecisions,
    interAgentIntakeReceipts: Array.isArray(state.interAgentIntakeReceipts)
      ? state.interAgentIntakeReceipts
      : defaults.interAgentIntakeReceipts,
    toolAdapterExecutions: Array.isArray(state.toolAdapterExecutions)
      ? state.toolAdapterExecutions
      : defaults.toolAdapterExecutions,
    lastCapabilityManifest: defaults.lastCapabilityManifest,
    lastCloneReadinessReport: defaults.lastCloneReadinessReport,
    lastReleaseContract: defaults.lastReleaseContract,
    currentTask: typeof state.currentTask === "string" ? state.currentTask : null,
    lastCompletedStep:
      typeof state.lastCompletedStep === "string" ? state.lastCompletedStep : null,
    nextSuggestedStep:
      typeof state.nextSuggestedStep === "string"
        ? (state.nextSuggestedStep as MarketingAgentState["nextSuggestedStep"])
        : null,
    pendingApprovals: Array.isArray(state.pendingApprovals)
      ? state.pendingApprovals.filter((item): item is string => typeof item === "string")
      : defaults.pendingApprovals,
    handoffQueue: Array.isArray(state.handoffQueue) ? state.handoffQueue : defaults.handoffQueue,
    contentPlanHistory,
    contentCTAHistory,
    contentDraftHistory,
    contentQueue,
    autoPublishHistory,
    publishExecutionHistory,
    publishReceiptHistory,
    lastContentPlan,
    lastContentDraft,
    lastPostingSummary,
    lastContentCalendarSummary,
    lastPublishCandidateSummary,
    lastMarketingReadinessSummary,
    lastAutoPublishSummary,
    updatedAt: typeof state.updatedAt === "string" ? state.updatedAt : defaults.updatedAt
  };

  normalizedState.lastCapabilityManifest = buildCapabilityManifest(normalizedState, {
    templateVersion: marketingTemplateVersion,
    profileId: getOptionalNonEmptyString(normalizedState.activeDepartmentProfile?.id),
    registeredAdapters: defaultToolAdapters
  });
  normalizedState.lastCloneReadinessReport =
    buildCloneReadinessContract(normalizedState, {
      templateVersion: marketingTemplateVersion
    });
  normalizedState.lastReleaseContract = buildReleaseContract(normalizedState, {
    templateVersion: marketingTemplateVersion
  });

  return normalizedState;
}

async function ensureRuntimeDirectory(): Promise<void> {
  await fs.mkdir(runtimeDataPath, { recursive: true });
}

async function writeDefaultStateFile(): Promise<void> {
  await ensureRuntimeDirectory();
  await fs.writeFile(
    stateFilePath,
    JSON.stringify(createDefaultState(), null, 2),
    "utf-8"
  );
}

export async function ensureStateFile(): Promise<void> {
  await ensureRuntimeDirectory();
  try {
    await fs.access(stateFilePath);
  } catch (error: unknown) {
    if (isErrnoException(error) && error.code !== "ENOENT") {
      throw error;
    }
    await writeDefaultStateFile();
  }
}

export function getRuntimeDataPath(): string {
  return runtimeDataPath;
}

export function getStateFilePath(): string {
  return stateFilePath;
}

export async function loadState(): Promise<MarketingAgentState> {
  await ensureStateFile();
  let raw: string;
  try {
    raw = await fs.readFile(stateFilePath, "utf-8");
  } catch (error: unknown) {
    if (!isErrnoException(error) || error.code !== "ENOENT") {
      throw error;
    }
    await writeDefaultStateFile();
    raw = await fs.readFile(stateFilePath, "utf-8");
  }
  return normalizeState(JSON.parse(raw));
}

export async function saveState(state: MarketingAgentState): Promise<void> {
  const nextState = normalizeState({
    ...state,
    updatedAt: new Date().toISOString()
  });

  await ensureRuntimeDirectory();
  await fs.writeFile(stateFilePath, JSON.stringify(nextState, null, 2), "utf-8");
}

export async function updateState(
  updater: (state: MarketingAgentState) => MarketingAgentState
): Promise<MarketingAgentState> {
  const currentState = await loadState();
  const nextState = updater(currentState);

  await saveState(nextState);

  return loadState();
}

export async function resetState(): Promise<MarketingAgentState> {
  const defaultState = createDefaultState();
  await ensureRuntimeDirectory();
  await saveState(defaultState);
  return loadState();
}
