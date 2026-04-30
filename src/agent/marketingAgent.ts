import { randomUUID } from "crypto";
import {
  CapabilityManifest,
  CloneReadinessContract,
  InterAgentIntakeDemoResult,
  InterAgentIntakeResult,
  InterAgentIntakeSummary,
  InterAgentIntakeContract,
  AgentBootstrapConfig,
  AgentBootstrapResult,
  AgentCapabilityKey,
  AgentHealthStatus,
  AgentOutputBundle,
  AgentReadinessStatus,
  AgentStatusContract,
  AgentTemplateContract,
  ApprovalItem,
  ApprovalSession,
  ApprovalSessionDemoResult,
  ApprovalSessionSummary,
  BoundaryDemoResult,
  BoundaryEvaluationResult,
  BoundarySummary,
  DepartmentHandoffContract,
  DepartmentProfile,
  ExecutionGateRecord,
  HandoffContractDemoResult,
  HandoffContractSummary,
  HandoffPayload,
  HandoffValidationResult,
  IntendedAction,
  LifecycleDemoResult,
  MarketingAgentState,
  MarketingAutoPublishDemoResult,
  MarketingContentStrengtheningDemoResult,
  MarketingTask,
  OperatingCycle,
  OperatingCycleDemoResult,
  OperatingCycleSummary,
  OutputSummary,
  PermissionResult,
  PlannerSuggestion,
  QueueDemoResult,
  QueueSelectionResult,
  QueueSummaryItem,
  ReleaseContract,
  RuntimePolicyContract,
  RuntimePolicySummary,
  StepRunResult,
  SupervisorCommand,
  SupervisorCommandIntakeResult,
  SupervisorCommandSummary,
  SupervisorIntakeDemoResult,
  TaskQueueItem,
  TaskQueuePriority,
  TemplateComplianceReport,
  TemplateDemoResult,
  ToolAdapterContract,
  ToolAdapterExecutionSummary,
  ToolAdapterInput,
  ToolAdapterOutput,
  ToolPayload,
  ToolAdapterDemoResult,
  ToolResult
} from "./types";
import { buildAgentStatusContract } from "./agentStatus";
import { buildCapabilityManifest } from "./capabilityManifest";
import { buildCloneReadinessContract } from "./cloneReadiness";
import { buildReleaseContract } from "./releaseContract";
import {
  acceptInterAgentIntake,
  buildInterAgentIntakeSummary,
  createInterAgentIntakeContract,
  evaluateInterAgentIntake,
  listInterAgentIntakeDecisions,
  listInterAgentIntakeReceipts,
  listInterAgentIntakes,
  rejectInterAgentIntake
} from "./agentIntake";
import {
  bootstrapDepartmentAgent,
  createBootstrapConfig,
  getLatestBootstrapResult
} from "./bootstrap";
import {
  getMarketingDepartmentProfile,
  listSupportedDepartmentProfileSeeds,
  resolveDepartmentProfile
} from "./departmentProfile";
import {
  buildRuntimePolicySummary,
  getMarketingRuntimePolicy,
  resolveRuntimePolicy
} from "./runtimePolicy";
import {
  buildSupervisorCommandSummary,
  createSupervisorCommand,
  createSupervisorCommandReceipt,
  evaluateSupervisorCommand,
  executeSupervisorCommand,
  listSupervisorCommandDecisions,
  listSupervisorCommandReceipts,
  listSupervisorCommands
} from "./supervisorIntake";
import { getMarketingAgentTemplateContract } from "./agentTemplate";
import { evaluateTemplateCompliance } from "./templateCompliance";
import {
  approveSession,
  getApprovalSessionByTaskId,
  listPendingApprovalSessions,
  listPendingApprovals,
  requestApprovalSession as createApprovalSessionRequest,
  requestRevision,
  resubmitPendingRevision
} from "../approvals/approvalInbox";
import { evaluateAction } from "../boundary/actionBoundary";
import { createIntendedAction } from "../boundary/actionClassifier";
import { openExecutionGate } from "../boundary/executionGate";
import {
  completeCurrentCycle,
  getCurrentCycle as getCurrentOperatingCycle,
  listOperatingCycles,
  pauseCurrentCycle,
  resumeCycleFromPreviousState,
  startOperatingCycle
} from "../cycles/operatingCycle";
import {
  buildSalesHandoff,
  buildSalesHandoffContractData,
  buildSalesHandoffPayload
} from "../handoff/handoffBuilder";
import {
  createHandoffContract,
  markContractInvalid,
  markContractQueued,
  markContractValidated
} from "../handoff/handoffContract";
import { validateHandoffContract } from "../handoff/handoffValidator";
import { executePlannedStep } from "../lifecycle/stepExecutor";
import {
  createTask as createLifecycleTask,
  getActiveTask as getActiveLifecycleTask,
  getTaskById,
  markTaskBlocked,
  queueSalesHandoff,
  startTask as startLifecycleTask
} from "../lifecycle/taskLifecycle";
import { getTaskOutputs } from "../outputs/outputStore";
import { canExecute } from "../permissions/approvalGuard";
import { decideNextSuggestedStep } from "../planner/nextStepPlanner";
import { clearActiveTask } from "../queue/taskQueue";
import { selectNextRunnableTask } from "../queue/queueSelector";
import { createExecutionReceipt } from "../receipts/executionReceipt";
import {
  buildContentCalendarSummary,
  buildWeeklyPostingSummary
} from "../content/contentCalendar";
import {
  buildCTASummary,
  buildMarketingReadinessSummary,
  createDemoContentCTA
} from "../content/contentCTA";
import {
  buildContentDraftSummary,
  createContentDraftFromPlan
} from "../content/contentDraft";
import { buildContentPlanSummary, createDemoContentPlan } from "../content/contentPlan";
import { buildPostingSummary, enqueueContentDraft } from "../content/contentQueue";
import {
  buildPublishCandidate,
  buildPublishCandidateSummary
} from "../content/publishCandidate";
import {
  buildAutoPublishSummary,
  selectAutoPublishCandidate
} from "../automation/autoPublisher";
import { createPublishExecution } from "../automation/publishExecution";
import { createPublishReceipt } from "../automation/publishReceipt";
import { loadState, resetState, saveState } from "../state/stateStore";
import { ToolRegistry } from "../tools/toolRegistry";
import {
  createDefaultToolAdapterRegistry,
  ToolAdapterRegistry
} from "../tools/toolAdapterRegistry";

function isExecutableStep(
  step: PlannerSuggestion
): step is Extract<
  PlannerSuggestion,
  | "define_campaign_goal"
  | "prepare_campaign_brief"
  | "request_approval"
  | "revise_campaign_outputs"
  | "handoff_to_sales"
> {
  return (
    step === "define_campaign_goal" ||
    step === "prepare_campaign_brief" ||
    step === "request_approval" ||
    step === "revise_campaign_outputs" ||
    step === "handoff_to_sales"
  );
}

export class MarketingAgent {
  private state: MarketingAgentState | null = null;
  private readonly toolRegistry: ToolRegistry;
  private readonly toolAdapterRegistry: ToolAdapterRegistry;

  constructor() {
    this.toolAdapterRegistry = createDefaultToolAdapterRegistry();
    this.toolRegistry = new ToolRegistry(this.toolAdapterRegistry);
  }

  async bootstrap(): Promise<MarketingAgentState> {
    this.state = await loadState();
    return this.state;
  }

  async reset(): Promise<MarketingAgentState> {
    this.state = await resetState();
    return this.state;
  }

  getState(): MarketingAgentState {
    if (!this.state) {
      throw new Error("Agent is not bootstrapped.");
    }

    return this.state;
  }

  async bootstrapAgent(
    config: Partial<AgentBootstrapConfig> = {}
  ): Promise<AgentBootstrapResult> {
    const state = this.getState();
    const profile = getMarketingDepartmentProfile();
    const runtimePolicy = getMarketingRuntimePolicy();
    const bootstrapConfig = createBootstrapConfig({
      ...config,
      agentId: config.agentId ?? state.agentId,
      department: "marketing",
      profileId: profile.id
    });
    const result = bootstrapDepartmentAgent(state, bootstrapConfig, profile);
    state.activeRuntimePolicy = runtimePolicy;
    state.lastRuntimePolicySummary = buildRuntimePolicySummary(runtimePolicy);
    await this.persistState();
    return result;
  }

  getDepartmentProfile(): DepartmentProfile {
    return resolveDepartmentProfile(this.getState().activeDepartmentProfile);
  }

  getBootstrapConfig(): AgentBootstrapConfig | null {
    return this.getState().bootstrapConfig;
  }

  getBootstrapHistory(): AgentBootstrapResult[] {
    return this.getState().bootstrapHistory;
  }

  getRuntimePolicy(): RuntimePolicyContract {
    return resolveRuntimePolicy(
      this.getState().activeRuntimePolicy,
      this.getDepartmentProfile().department
    );
  }

  getRuntimePolicySummary(): RuntimePolicySummary {
    return buildRuntimePolicySummary(this.getRuntimePolicy());
  }

  getBootstrapSummary(): {
    agentId: string;
    department: DepartmentProfile["department"];
    profileId: string;
    loadedCapabilitiesCount: number;
    enabledFeatures: string[];
    bootstrapHistoryCount: number;
    latestBootstrapSummary: string;
  } {
    const state = this.getState();
    const latestBootstrap = getLatestBootstrapResult(state);
    const profile = this.getDepartmentProfile();

    return {
      agentId: state.agentId,
      department: profile.department,
      profileId: profile.id,
      loadedCapabilitiesCount: latestBootstrap?.loadedCapabilities.length ?? 0,
      enabledFeatures: latestBootstrap?.enabledFeatures ?? [],
      bootstrapHistoryCount: state.bootstrapHistory.length,
      latestBootstrapSummary:
        latestBootstrap?.bootstrapSummary ?? "Agent has not been bootstrapped yet."
    };
  }

  getAgentStatusContract(): AgentStatusContract {
    const templateContract = this.getTemplateContract();

    return buildAgentStatusContract(this.getState(), {
      templateId: templateContract.id,
      templateVersion: templateContract.version
    });
  }

  getReadinessStatus(): AgentReadinessStatus {
    return this.getAgentStatusContract().readinessStatus;
  }

  getHealthStatus(): AgentHealthStatus {
    return this.getAgentStatusContract().healthStatus;
  }

  getStatusSummaryLine(): string {
    return this.getAgentStatusContract().statusSummaryLine;
  }

  getSupervisorCommands(): {
    commands: SupervisorCommand[];
    decisions: ReturnType<typeof listSupervisorCommandDecisions>;
    receipts: ReturnType<typeof listSupervisorCommandReceipts>;
  } {
    const state = this.getState();

    return {
      commands: listSupervisorCommands(state),
      decisions: listSupervisorCommandDecisions(state),
      receipts: listSupervisorCommandReceipts(state)
    };
  }

  getSupervisorCommandSummary(): SupervisorCommandSummary {
    return buildSupervisorCommandSummary(this.getState());
  }

  getInterAgentIntakes(): {
    contracts: InterAgentIntakeContract[];
    decisions: ReturnType<typeof listInterAgentIntakeDecisions>;
    receipts: ReturnType<typeof listInterAgentIntakeReceipts>;
  } {
    const state = this.getState();

    return {
      contracts: listInterAgentIntakes(state),
      decisions: listInterAgentIntakeDecisions(state),
      receipts: listInterAgentIntakeReceipts(state)
    };
  }

  getInterAgentIntakeSummary(): InterAgentIntakeSummary {
    return buildInterAgentIntakeSummary(this.getState());
  }

  getToolAdapters(): ToolAdapterContract[] {
    return this.toolAdapterRegistry.listAdapters();
  }

  getToolAdapterExecutionSummary(): ToolAdapterExecutionSummary {
    const executions = this.getState().toolAdapterExecutions;

    return {
      totalExecutions: executions.length,
      successExecutions: executions.filter((item) => item.status === "success").length,
      failedExecutions: executions.filter((item) => item.status === "failed").length,
      adaptersRegistered: this.getToolAdapters().length
    };
  }

  getCapabilityManifest(): CapabilityManifest {
    return buildCapabilityManifest(this.getState(), {
      templateVersion: this.getTemplateContract().version,
      profileId: this.getDepartmentProfile().id,
      registeredAdapters: this.getToolAdapters()
    });
  }

  getCapabilityManifestSummary(): {
    totalCapabilities: number;
    enabledCapabilities: number;
    mockCapabilities: number;
    supervisorAccessibleCapabilities: number;
    summaryLine: string;
  } {
    const manifest = this.getCapabilityManifest();

    return {
      totalCapabilities: manifest.totalCapabilities,
      enabledCapabilities: manifest.enabledCapabilities,
      mockCapabilities: manifest.mockCapabilities,
      supervisorAccessibleCapabilities:
        manifest.supervisorAccessibleCapabilities,
      summaryLine: manifest.summaryLine
    };
  }

  getCloneReadinessContract(): CloneReadinessContract {
    return buildCloneReadinessContract(this.getState(), {
      templateVersion: this.getTemplateContract().version
    });
  }

  getCloneReadinessSummary(): {
    readinessStatus: CloneReadinessContract["readinessStatus"];
    reusableFoundationCount: number;
    marketingSpecificCount: number;
    requiredCloneStepCount: number;
    summaryLine: string;
  } {
    const contract = this.getCloneReadinessContract();

    return {
      readinessStatus: contract.readinessStatus,
      reusableFoundationCount: contract.reusableFoundationCount,
      marketingSpecificCount: contract.marketingSpecificCount,
      requiredCloneStepCount: contract.requiredCloneStepCount,
      summaryLine: contract.summaryLine
    };
  }

  getReleaseContract(): ReleaseContract {
    const templateContract = this.getTemplateContract();

    return buildReleaseContract(this.getState(), {
      templateVersion: templateContract.version,
      statusContractAvailable: true
    });
  }

  getReleaseSummary(): {
    releaseVersion: string;
    readinessStatus: ReleaseContract["readinessStatus"];
    includedCapabilityCount: number;
    mockFeatureCount: number;
    knownLimitCount: number;
    summaryLine: string;
  } {
    const contract = this.getReleaseContract();

    return {
      releaseVersion: contract.releaseVersion,
      readinessStatus: contract.readinessStatus,
      includedCapabilityCount: contract.includedCapabilityCount,
      mockFeatureCount: contract.mockFeatureCount,
      knownLimitCount: contract.knownLimitCount,
      summaryLine: contract.summaryLine
    };
  }

  getDeclaredCapabilities(): AgentCapabilityKey[] {
    const presetCapabilities = this.getState().activeDepartmentProfile?.capabilityPreset;

    if (presetCapabilities && presetCapabilities.length > 0) {
      return [...presetCapabilities];
    }

    return getMarketingDepartmentProfile().capabilityPreset;
  }

  getTemplateContract(): AgentTemplateContract {
    return getMarketingAgentTemplateContract();
  }

  private collectMissingRequiredFieldPaths(
    value: unknown,
    path = ""
  ): string[] {
    if (value == null) {
      return [path || "<root>"];
    }

    if (typeof value === "string") {
      return value.trim().length === 0 ? [path || "<root>"] : [];
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return [path || "<root>"];
      }

      return value.flatMap((item, index) =>
        this.collectMissingRequiredFieldPaths(item, `${path}[${index}]`)
      );
    }

    if (typeof value === "object") {
      const entries = Object.entries(value as Record<string, unknown>);
      if (entries.length === 0) {
        return [path || "<root>"];
      }

      return entries.flatMap(([key, nestedValue]) =>
        this.collectMissingRequiredFieldPaths(
          nestedValue,
          path ? `${path}.${key}` : key
        )
      );
    }

    return [];
  }

  private assertRequiredFields(summaryName: string, value: unknown): void {
    const missing = this.collectMissingRequiredFieldPaths(value);
    if (missing.length > 0) {
      throw new Error(
        `${summaryName} missing required field(s): ${missing.join(", ")}`
      );
    }
  }

  private async persistState(): Promise<MarketingAgentState> {
    await saveState(this.getState());
    this.state = await loadState();
    return this.state;
  }

  async runMarketingContentStrengtheningDemo(): Promise<MarketingContentStrengtheningDemoResult> {
    const state = this.getState();
    const contentPlan = createDemoContentPlan();
    const contentCTA = createDemoContentCTA(
      contentPlan,
      contentPlan.plannedAtLabel
    );
    const contentDraft = createContentDraftFromPlan(
      contentPlan,
      contentCTA,
      "facebook_page",
      contentPlan.plannedAtLabel
    );
    const queueItem = enqueueContentDraft(contentDraft, {
      queueItemId: "queue-item-marketing-001",
      scheduledLabel: "next_business_day_morning",
      queuePriority: "high",
      queuedAtLabel: contentDraft.createdAtLabel
    });
    const contentCalendarSummary = buildContentCalendarSummary(
      [contentPlan],
      [contentDraft],
      [queueItem]
    );
    const publishCandidate = buildPublishCandidate(
      contentDraft,
      queueItem,
      queueItem.queuedAtLabel
    );
    const contentPlanPlatformTargets = contentPlan.platformTargets.join(", ");
    const contentPlanAngles = contentPlan.suggestedContentAngles.join(", ");
    const contentCalendarPlatforms = contentCalendarSummary.primaryPlatforms.join(", ");
    const contentPlanSummary = [
      buildContentPlanSummary(contentPlan),
      `contentPlanId=${contentPlan.contentPlanId}; campaignTheme=${contentPlan.campaignTheme}; audienceIntent=${contentPlan.audienceIntent}; contentGoal=${contentPlan.contentGoal}; primaryMessage=${contentPlan.primaryMessage}; platformTargets=${contentPlanPlatformTargets}; suggestedContentAngles=${contentPlanAngles}; plannedAtLabel=${contentPlan.plannedAtLabel}.`
    ].join(" ");
    const ctaSummary = [
      buildCTASummary(contentCTA),
      `ctaId=${contentCTA.ctaId}; ctaType=${contentCTA.ctaType}; ctaText=${contentCTA.ctaText}; ctaIntent=${contentCTA.ctaIntent}; destinationHint=${contentCTA.destinationHint}; createdAtLabel=${contentCTA.createdAtLabel}.`
    ].join(" ");
    const contentDraftSummary = [
      buildContentDraftSummary(contentDraft),
      `contentDraftId=${contentDraft.contentDraftId}; contentPlanId=${contentDraft.contentPlanId}; ctaId=${contentDraft.ctaId}; headline=${contentDraft.headline}; hookLine=${contentDraft.hookLine}; bodySummary=${contentDraft.bodySummary}; callToAction=${contentDraft.callToAction}; visualDirection=${contentDraft.visualDirection}; platformTarget=${contentDraft.platformTarget}; draftStatus=${contentDraft.draftStatus}; createdAtLabel=${contentDraft.createdAtLabel}.`
    ].join(" ");
    const postingSummary = [
      buildPostingSummary([queueItem]),
      `queueItemId=${queueItem.queueItemId}; contentDraftId=${queueItem.contentDraftId}; platformTarget=${queueItem.platformTarget}; scheduledLabel=${queueItem.scheduledLabel}; queuePriority=${queueItem.queuePriority}; queueStatus=${queueItem.queueStatus}; queuedAtLabel=${queueItem.queuedAtLabel}.`
    ].join(" ");
    const weeklyPostingSummary = [
      buildWeeklyPostingSummary(contentCalendarSummary),
      `totalPlannedItems=${contentCalendarSummary.totalPlannedItems}; totalQueuedItems=${contentCalendarSummary.totalQueuedItems}; totalReadyForReview=${contentCalendarSummary.totalReadyForReview}; totalScheduledItems=${contentCalendarSummary.totalScheduledItems}; primaryPlatforms=${contentCalendarPlatforms}; topCampaignTheme=${contentCalendarSummary.topCampaignTheme}.`
    ].join(" ");
    const publishCandidateSummary = [
      buildPublishCandidateSummary(publishCandidate),
      `publishCandidateId=${publishCandidate.publishCandidateId}; contentDraftId=${publishCandidate.contentDraftId}; platformTarget=${publishCandidate.platformTarget}; publishReadiness=${publishCandidate.publishReadiness}; publishReasonSummary=${publishCandidate.publishReasonSummary}; approvalHint=${publishCandidate.approvalHint}; createdAtLabel=${publishCandidate.createdAtLabel}.`
    ].join(" ");
    const marketingReadinessSummaryBase = buildMarketingReadinessSummary({
      plan: contentPlan,
      cta: contentCTA,
      draft: contentDraft,
      queueItem,
      publishCandidate,
      generatedAtLabel: publishCandidate.createdAtLabel
    });
    const marketingReadinessSummary = {
      ...marketingReadinessSummaryBase,
      summaryLine: [
        marketingReadinessSummaryBase.summaryLine,
        `generatedAtLabel=${marketingReadinessSummaryBase.generatedAtLabel}; contentPlanId=${contentPlan.contentPlanId}; ctaId=${contentCTA.ctaId}; contentDraftId=${contentDraft.contentDraftId}; queueItemId=${queueItem.queueItemId}; publishCandidateId=${publishCandidate.publishCandidateId}.`
      ].join(" ")
    };
    const result: MarketingContentStrengtheningDemoResult = {
      contentPlan,
      contentCTA,
      contentDraft,
      queueItem,
      contentPlanSummary,
      ctaSummary,
      contentDraftSummary,
      postingSummary,
      contentCalendarSummary,
      weeklyPostingSummary,
      publishCandidate,
      publishCandidateSummary,
      marketingReadinessSummary
    };
    const contentPlanSummaryFields = {
      summary: result.contentPlanSummary,
      contentPlanId: result.contentPlan.contentPlanId,
      campaignTheme: result.contentPlan.campaignTheme,
      audienceIntent: result.contentPlan.audienceIntent,
      contentGoal: result.contentPlan.contentGoal,
      primaryMessage: result.contentPlan.primaryMessage,
      platformTargets: result.contentPlan.platformTargets,
      suggestedContentAngles: result.contentPlan.suggestedContentAngles,
      plannedAtLabel: result.contentPlan.plannedAtLabel
    };
    const ctaSummaryFields = {
      summary: result.ctaSummary,
      ctaId: result.contentCTA.ctaId,
      ctaType: result.contentCTA.ctaType,
      ctaText: result.contentCTA.ctaText,
      ctaIntent: result.contentCTA.ctaIntent,
      destinationHint: result.contentCTA.destinationHint,
      createdAtLabel: result.contentCTA.createdAtLabel
    };
    const contentDraftSummaryFields = {
      summary: result.contentDraftSummary,
      contentDraftId: result.contentDraft.contentDraftId,
      contentPlanId: result.contentDraft.contentPlanId,
      ctaId: result.contentDraft.ctaId,
      headline: result.contentDraft.headline,
      hookLine: result.contentDraft.hookLine,
      bodySummary: result.contentDraft.bodySummary,
      callToAction: result.contentDraft.callToAction,
      visualDirection: result.contentDraft.visualDirection,
      platformTarget: result.contentDraft.platformTarget,
      draftStatus: result.contentDraft.draftStatus,
      createdAtLabel: result.contentDraft.createdAtLabel
    };
    const postingSummaryFields = {
      summary: result.postingSummary,
      queueItemId: result.queueItem.queueItemId,
      contentDraftId: result.queueItem.contentDraftId,
      platformTarget: result.queueItem.platformTarget,
      scheduledLabel: result.queueItem.scheduledLabel,
      queuePriority: result.queueItem.queuePriority,
      queueStatus: result.queueItem.queueStatus,
      queuedAtLabel: result.queueItem.queuedAtLabel
    };
    const weeklyPostingSummaryFields = {
      summary: result.weeklyPostingSummary,
      totalPlannedItems: result.contentCalendarSummary.totalPlannedItems,
      totalQueuedItems: result.contentCalendarSummary.totalQueuedItems,
      totalReadyForReview: result.contentCalendarSummary.totalReadyForReview,
      totalScheduledItems: result.contentCalendarSummary.totalScheduledItems,
      primaryPlatforms: result.contentCalendarSummary.primaryPlatforms,
      topCampaignTheme: result.contentCalendarSummary.topCampaignTheme
    };
    const publishCandidateSummaryFields = {
      summary: result.publishCandidateSummary,
      publishCandidateId: result.publishCandidate.publishCandidateId,
      contentDraftId: result.publishCandidate.contentDraftId,
      platformTarget: result.publishCandidate.platformTarget,
      publishReadiness: result.publishCandidate.publishReadiness,
      publishReasonSummary: result.publishCandidate.publishReasonSummary,
      approvalHint: result.publishCandidate.approvalHint,
      createdAtLabel: result.publishCandidate.createdAtLabel
    };
    const marketingReadinessSummaryFields = {
      summaryLine: result.marketingReadinessSummary.summaryLine,
      contentPlanningReady: result.marketingReadinessSummary.contentPlanningReady,
      ctaReady: result.marketingReadinessSummary.ctaReady,
      draftingReady: result.marketingReadinessSummary.draftingReady,
      postingQueueReady: result.marketingReadinessSummary.postingQueueReady,
      calendarReady: result.marketingReadinessSummary.calendarReady,
      publishCandidateReady: result.marketingReadinessSummary.publishCandidateReady,
      inquiryGenerationReady: result.marketingReadinessSummary.inquiryGenerationReady,
      generatedAtLabel: result.marketingReadinessSummary.generatedAtLabel,
      contentPlanId: result.contentPlan.contentPlanId,
      ctaId: result.contentCTA.ctaId,
      contentDraftId: result.contentDraft.contentDraftId,
      queueItemId: result.queueItem.queueItemId,
      publishCandidateId: result.publishCandidate.publishCandidateId
    };
    const latestMarketingSummaryState = {
      contentPlanHistory: [result.contentPlan],
      contentCTAHistory: [result.contentCTA],
      contentDraftHistory: [result.contentDraft],
      contentQueue: [result.queueItem],
      lastContentPlan: result.contentPlan,
      lastContentDraft: result.contentDraft,
      lastPostingSummary: result.postingSummary,
      lastContentCalendarSummary: result.contentCalendarSummary,
      lastPublishCandidateSummary: result.publishCandidate,
      lastMarketingReadinessSummary: result.marketingReadinessSummary
    };

    this.assertRequiredFields("Marketing content plan", result.contentPlan);
    this.assertRequiredFields("Marketing CTA", result.contentCTA);
    this.assertRequiredFields("Marketing content draft", result.contentDraft);
    this.assertRequiredFields("Marketing posting queue item", result.queueItem);
    this.assertRequiredFields(
      "Marketing content calendar summary",
      result.contentCalendarSummary
    );
    this.assertRequiredFields(
      "Marketing publish candidate",
      result.publishCandidate
    );
    this.assertRequiredFields(
      "Marketing readiness summary",
      result.marketingReadinessSummary
    );
    this.assertRequiredFields(
      "Marketing content plan summary fields",
      contentPlanSummaryFields
    );
    this.assertRequiredFields("Marketing CTA summary fields", ctaSummaryFields);
    this.assertRequiredFields(
      "Marketing content draft summary fields",
      contentDraftSummaryFields
    );
    this.assertRequiredFields(
      "Marketing posting summary fields",
      postingSummaryFields
    );
    this.assertRequiredFields(
      "Marketing weekly posting summary fields",
      weeklyPostingSummaryFields
    );
    this.assertRequiredFields(
      "Marketing publish candidate summary fields",
      publishCandidateSummaryFields
    );
    this.assertRequiredFields(
      "Marketing readiness summary fields",
      marketingReadinessSummaryFields
    );
    this.assertRequiredFields(
      "Marketing latest summary persistence fields",
      latestMarketingSummaryState
    );

    Object.assign(state, latestMarketingSummaryState);

    await this.persistState();

    return result;
  }

  async runMarketingAutoPublishDemo(): Promise<MarketingAutoPublishDemoResult> {
    const state = this.getState();
    if (state.contentQueue.length === 0 || state.contentDraftHistory.length === 0) {
      await this.runMarketingContentStrengtheningDemo();
    }

    const currentState = this.getState();
    const autoPublish = selectAutoPublishCandidate(currentState.contentQueue);
    const publishExecution = createPublishExecution(autoPublish);
    const publishReceipt = createPublishReceipt(publishExecution);
    const selectedQueueItemId = autoPublish.selectedQueueItemId ?? "none";
    const selectedContentDraftId = autoPublish.contentDraftId ?? "none";
    const selectedPlatformTarget = autoPublish.platformTarget ?? "none";
    const autoPublishSummary = [
      buildAutoPublishSummary(autoPublish),
      `autoPublishId=${autoPublish.autoPublishId}; selectionStatus=${autoPublish.selectionStatus}; selectionReason=${autoPublish.selectionReason}; selectedAtLabel=${autoPublish.selectedAtLabel}; selectedQueueItemId=${selectedQueueItemId}; contentDraftId=${selectedContentDraftId}; platformTarget=${selectedPlatformTarget}.`,
      publishExecution.executionSummary,
      `publishExecutionId=${publishExecution.publishExecutionId}; contentDraftId=${publishExecution.contentDraftId}; platformTarget=${publishExecution.platformTarget}; executionMode=${publishExecution.executionMode}; executionStatus=${publishExecution.executionStatus}; executedAtLabel=${publishExecution.executedAtLabel}.`,
      publishReceipt.receiptSummary,
      `publishReceiptId=${publishReceipt.publishReceiptId}; publishExecutionId=${publishReceipt.publishExecutionId}; receiptStatus=${publishReceipt.receiptStatus}; recordedAtLabel=${publishReceipt.recordedAtLabel}.`
    ].join(" ");
    const result: MarketingAutoPublishDemoResult = {
      autoPublish,
      publishExecution,
      publishReceipt,
      autoPublishSummary
    };
    const autoPublishSummaryFields = {
      summary: result.autoPublishSummary,
      autoPublishId: result.autoPublish.autoPublishId,
      selectionStatus: result.autoPublish.selectionStatus,
      selectionReason: result.autoPublish.selectionReason,
      selectedAtLabel: result.autoPublish.selectedAtLabel,
      selectedQueueItemId,
      contentDraftId: selectedContentDraftId,
      platformTarget: selectedPlatformTarget,
      publishExecutionId: result.publishExecution.publishExecutionId,
      publishExecutionContentDraftId: result.publishExecution.contentDraftId,
      publishExecutionPlatformTarget: result.publishExecution.platformTarget,
      executionMode: result.publishExecution.executionMode,
      executionStatus: result.publishExecution.executionStatus,
      executionSummary: result.publishExecution.executionSummary,
      executedAtLabel: result.publishExecution.executedAtLabel,
      publishReceiptId: result.publishReceipt.publishReceiptId,
      publishReceiptExecutionId: result.publishReceipt.publishExecutionId,
      receiptStatus: result.publishReceipt.receiptStatus,
      receiptSummary: result.publishReceipt.receiptSummary,
      recordedAtLabel: result.publishReceipt.recordedAtLabel
    };
    const autoPublishSelectionRequiredFields =
      result.autoPublish.selectionStatus === "selected"
        ? {
            autoPublishId: result.autoPublish.autoPublishId,
            selectedQueueItemId: result.autoPublish.selectedQueueItemId,
            contentDraftId: result.autoPublish.contentDraftId,
            platformTarget: result.autoPublish.platformTarget,
            selectionStatus: result.autoPublish.selectionStatus,
            selectionReason: result.autoPublish.selectionReason,
            selectedAtLabel: result.autoPublish.selectedAtLabel
          }
        : {
            autoPublishId: result.autoPublish.autoPublishId,
            selectionStatus: result.autoPublish.selectionStatus,
            selectionReason: result.autoPublish.selectionReason,
            selectedAtLabel: result.autoPublish.selectedAtLabel
          };
    const latestAutoPublishSummaryState = {
      autoPublishHistory: [result.autoPublish],
      publishExecutionHistory: [result.publishExecution],
      publishReceiptHistory: [result.publishReceipt],
      lastAutoPublishSummary: result.autoPublishSummary
    };
    const latestAutoPublishSummaryStateFields = {
      autoPublishHistory: [autoPublishSelectionRequiredFields],
      publishExecutionHistory: latestAutoPublishSummaryState.publishExecutionHistory,
      publishReceiptHistory: latestAutoPublishSummaryState.publishReceiptHistory,
      lastAutoPublishSummary: latestAutoPublishSummaryState.lastAutoPublishSummary
    };

    this.assertRequiredFields(
      "Marketing auto publish selection",
      autoPublishSelectionRequiredFields
    );
    this.assertRequiredFields(
      "Marketing publish execution",
      result.publishExecution
    );
    this.assertRequiredFields(
      "Marketing publish receipt",
      result.publishReceipt
    );
    this.assertRequiredFields(
      "Marketing auto publish summary fields",
      autoPublishSummaryFields
    );
    this.assertRequiredFields(
      "Marketing latest auto publish summary persistence fields",
      latestAutoPublishSummaryStateFields
    );

    Object.assign(currentState, latestAutoPublishSummaryState);

    await this.persistState();

    return result;
  }

  async startCycle(note?: string): Promise<OperatingCycle> {
    const state = this.getState();
    const cycle = startOperatingCycle(state, note);
    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : state.nextSuggestedStep;
    await this.persistState();
    return cycle;
  }

  async pauseCycle(note?: string): Promise<OperatingCycle> {
    const cycle = pauseCurrentCycle(this.getState(), note);
    await this.persistState();
    return cycle;
  }

  async completeCycle(note?: string): Promise<OperatingCycle> {
    const cycle = completeCurrentCycle(this.getState(), note);
    await this.persistState();
    return cycle;
  }

  getCurrentCycle(): OperatingCycle | null {
    return getCurrentOperatingCycle(this.getState()) ?? null;
  }

  getCycleHistory(): OperatingCycle[] {
    return listOperatingCycles(this.getState());
  }

  getCycleSummary(): OperatingCycleSummary {
    const cycles = this.getCycleHistory();
    const unfinishedTaskCount = this.getState().tasks.filter(
      (task) => task.status !== "completed" && task.status !== "handed_off"
    ).length;

    return {
      currentCycleId: this.getState().currentCycleId,
      totalCycles: cycles.length,
      runningCycles: cycles.filter((cycle) => cycle.status === "running").length,
      pausedCycles: cycles.filter((cycle) => cycle.status === "paused").length,
      completedCycles: cycles.filter((cycle) => cycle.status === "completed").length,
      latestCycleNumber: cycles.reduce(
        (max, cycle) => Math.max(max, cycle.cycleNumber),
        0
      ),
      unfinishedTaskCount
    };
  }

  getTemplateComplianceReport(): TemplateComplianceReport {
    return evaluateTemplateCompliance(
      this,
      this.getState(),
      this.getTemplateContract(),
      this.getDeclaredCapabilities()
    );
  }

  async runTemplateComplianceCheck(): Promise<TemplateComplianceReport> {
    const state = this.getState();
    const report = this.getTemplateComplianceReport();

    state.templateComplianceReports.push(report);
    await this.persistState();

    return report;
  }

  async resumeUnfinishedWork(note = "Resumed unfinished work"): Promise<OperatingCycle> {
    const state = this.getState();
    const cycle = resumeCycleFromPreviousState(state, note);
    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : state.nextSuggestedStep;
    await this.persistState();
    return cycle;
  }

  private appendApprovalEventReceipt(
    taskId: string,
    sessionId: string,
    summary: string
  ): void {
    this.getState().receipts.push(
      createExecutionReceipt({
        taskId,
        stepId: `approval-session:${sessionId}`,
        status: "success",
        summary,
        eventType: "approval_event"
      })
    );
  }

  private appendBoundaryEventReceipt(
    taskId: string,
    intendedActionId: string,
    status: string,
    summary: string
  ): void {
    this.getState().receipts.push(
      createExecutionReceipt({
        taskId,
        stepId: `boundary:${intendedActionId}`,
        status,
        summary,
        eventType: "boundary_event"
      })
    );
  }

  private appendHandoffEventReceipt(
    taskId: string,
    contractId: string,
    status: string,
    summary: string
  ): void {
    this.getState().receipts.push(
      createExecutionReceipt({
        taskId,
        stepId: `handoff-contract:${contractId}`,
        status,
        summary,
        eventType: "handoff_event"
      })
    );
  }

  async decideNextStep(taskId?: string): Promise<PlannerSuggestion> {
    const state = this.getState();
    state.nextSuggestedStep = decideNextSuggestedStep(state, taskId);
    await this.persistState();
    return this.getState().nextSuggestedStep ?? "idle";
  }

  async createTask(
    title: string,
    goal: string,
    priority: TaskQueuePriority = "normal"
  ): Promise<MarketingTask> {
    const state = this.getState();
    const task = createLifecycleTask(state, { title, goal, priority });
    const currentCycle = getCurrentOperatingCycle(state);

    if (currentCycle && !currentCycle.createdTaskIds.includes(task.id)) {
      currentCycle.createdTaskIds.push(task.id);
      currentCycle.updatedAt = new Date().toISOString();
    }

    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : decideNextSuggestedStep(state, task.id);
    await this.persistState();
    return task;
  }

  async startTask(taskId: string): Promise<MarketingTask> {
    const state = this.getState();
    const task = startLifecycleTask(state, taskId);
    state.nextSuggestedStep = decideNextSuggestedStep(state, task.id);
    await this.persistState();
    return task;
  }

  getTaskQueue(): TaskQueueItem[] {
    return this.getState().taskQueue;
  }

  getActiveTask(): MarketingTask | null {
    return getActiveLifecycleTask(this.getState()) ?? null;
  }

  async autoSelectActiveTask(): Promise<QueueSelectionResult> {
    const state = this.getState();
    const selection = selectNextRunnableTask(state);

    if (!selection.selectedTaskId) {
      clearActiveTask(state);
      state.currentTask = null;
      state.nextSuggestedStep = "idle";
      await this.persistState();
      return selection;
    }

    if (selection.reason === "kept_current_active" && state.activeTaskId === selection.selectedTaskId) {
      state.nextSuggestedStep = decideNextSuggestedStep(state, selection.selectedTaskId);
      await this.persistState();
      return selection;
    }

    const task = startLifecycleTask(state, selection.selectedTaskId);
    state.nextSuggestedStep = decideNextSuggestedStep(state, task.id);
    await this.persistState();

    return selection;
  }

  async runNextAvailableStep(): Promise<StepRunResult> {
    await this.autoSelectActiveTask();

    const state = this.getState();
    const task = this.getActiveTask();

    if (!task) {
      state.nextSuggestedStep = "idle";
      await this.persistState();
      return {
        plannedStep: "idle",
        executedStep: null,
        receipt: null,
        taskStatus: null
      };
    }

    const plannedStep = decideNextSuggestedStep(state, task.id);
    state.nextSuggestedStep = plannedStep;

    if (!isExecutableStep(plannedStep)) {
      await this.persistState();
      return {
        plannedStep,
        executedStep: null,
        receipt: null,
        taskStatus: task.status
      };
    }

    const execution = await executePlannedStep({
      state,
      taskId: task.id,
      stepName: plannedStep,
      toolRegistry: this.toolRegistry
    });

    state.receipts.push(execution.receipt);
    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : "idle";
    await this.persistState();

    return {
      plannedStep,
      executedStep: plannedStep,
      receipt: execution.receipt,
      taskStatus: getTaskById(this.getState(), task.id)?.status ?? null
    };
  }

  async runNextStep(): Promise<StepRunResult> {
    return this.runNextAvailableStep();
  }

  async requestApprovalSession(): Promise<ApprovalSession | null> {
    const state = this.getState();
    const task = this.getActiveTask();

    if (!task) {
      return null;
    }

    const permission = this.checkPermission("publish_campaign");
    const outputSummary = this.getOutputSummary(task.id);
    const requestSummary =
      `Task: ${task.title}; action: ${permission.action}; outputs: ` +
      `briefs=${outputSummary.briefsCount}, ` +
      `messageDrafts=${outputSummary.messageDraftsCount}, ` +
      `channelPlans=${outputSummary.channelPlansCount}, ` +
      `salesHandoffNotes=${outputSummary.salesHandoffNotesCount}`;

    const intendedAction = createIntendedAction({
      taskId: task.id,
      stepName: "request_approval",
      actionType: "approval_submission",
      target: permission.action,
      description: "Submit campaign outputs for approval"
    });
    const boundaryEvaluation = evaluateAction(
      intendedAction,
      this.getDepartmentProfile(),
      this.getRuntimePolicy()
    );

    state.intendedActions.push(intendedAction);
    state.boundaryEvaluations.push(boundaryEvaluation);

    const session = createApprovalSessionRequest(
      state,
      task.id,
      permission.action,
      requestSummary
    );
    openExecutionGate(state, task.id, intendedAction, boundaryEvaluation, session.id);

    this.appendApprovalEventReceipt(task.id, session.id, "approval session requested");
    this.appendBoundaryEventReceipt(
      task.id,
      intendedAction.id,
      "gated",
      "action gated pending approval session"
    );
    state.nextSuggestedStep = decideNextSuggestedStep(state, task.id);
    await this.persistState();

    return session;
  }

  async approvePendingApproval(): Promise<ApprovalItem | null> {
    const pending = this.getPendingApprovals();

    if (pending.length === 0) {
      return null;
    }

    const state = this.getState();
    const session = approveSession(state, pending[0].sessionId);
    this.appendApprovalEventReceipt(
      session.taskId,
      session.id,
      "approval session approved"
    );
    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : "idle";
    await this.persistState();

    return state.approvals.find((item) => item.sessionId === session.id) ?? null;
  }

  async requestRevisionOnPendingSession(
    note = "Need stronger CTA and clearer message"
  ): Promise<ApprovalSession | null> {
    const state = this.getState();
    const pendingSessions = listPendingApprovalSessions(state);

    if (pendingSessions.length === 0) {
      state.nextSuggestedStep = state.activeTaskId
        ? decideNextSuggestedStep(state, state.activeTaskId)
        : "idle";
      await this.persistState();
      return null;
    }

    const session = requestRevision(
      state,
      pendingSessions[0].id,
      "marketing_director_mock",
      note
    );

    this.appendApprovalEventReceipt(session.taskId, session.id, "revision requested");
    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : "idle";
    await this.persistState();

    return session;
  }

  async approvePendingSession(
    note = "Approved after revision"
  ): Promise<ApprovalSession | null> {
    const state = this.getState();
    const pendingSessions = listPendingApprovalSessions(state);

    if (pendingSessions.length === 0) {
      state.nextSuggestedStep = state.activeTaskId
        ? decideNextSuggestedStep(state, state.activeTaskId)
        : "idle";
      await this.persistState();
      return null;
    }

    const session = approveSession(
      state,
      pendingSessions[0].id,
      "marketing_director_mock",
      note
    );

    this.appendApprovalEventReceipt(session.taskId, session.id, "approval approved");
    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : "idle";
    await this.persistState();

    return session;
  }

  async resubmitRevisionSession(
    note = "Updated CTA and messaging"
  ): Promise<ApprovalSession | null> {
    const state = this.getState();
    const revisionSession = [...state.approvalSessions]
      .reverse()
      .find(
        (session) =>
          session.status === "revision_requested" || session.status === "rejected"
      );

    if (!revisionSession) {
      state.nextSuggestedStep = state.activeTaskId
        ? decideNextSuggestedStep(state, state.activeTaskId)
        : "idle";
      await this.persistState();
      return null;
    }

    const session = resubmitPendingRevision(state, revisionSession.id, note);
    this.appendApprovalEventReceipt(session.taskId, session.id, "approval resubmitted");
    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : "idle";
    await this.persistState();

    return session;
  }

  getPendingApprovals(): ApprovalItem[] {
    return listPendingApprovals(this.getState());
  }

  getApprovalSessions(): ApprovalSession[] {
    return this.getState().approvalSessions;
  }

  getIntendedActions(): IntendedAction[] {
    return this.getState().intendedActions;
  }

  getBoundaryEvaluations(): BoundaryEvaluationResult[] {
    return this.getState().boundaryEvaluations;
  }

  getExecutionGates(): ExecutionGateRecord[] {
    return this.getState().executionGates;
  }

  getBoundarySummary(taskId?: string): BoundarySummary {
    const intendedActions = taskId
      ? this.getState().intendedActions.filter((item) => item.taskId === taskId)
      : this.getState().intendedActions;
    const boundaryEvaluations = taskId
      ? this.getState().boundaryEvaluations.filter((item) => item.taskId === taskId)
      : this.getState().boundaryEvaluations;
    const executionGates = taskId
      ? this.getState().executionGates.filter((item) => item.taskId === taskId)
      : this.getState().executionGates;

    return {
      intendedActionsCount: intendedActions.length,
      boundaryEvaluationsCount: boundaryEvaluations.length,
      openGatesCount: executionGates.filter((gate) => gate.status === "open").length,
      deniedActionsCount: boundaryEvaluations.filter(
        (item) => item.decision === "denied"
      ).length,
      approvalRequiredActionsCount: boundaryEvaluations.filter(
        (item) => item.decision === "approval_required"
      ).length,
      allowedActionsCount: boundaryEvaluations.filter(
        (item) => item.decision === "allowed"
      ).length
    };
  }

  getApprovalSessionSummary(taskId?: string): ApprovalSessionSummary {
    const sessions = taskId
      ? this.getState().approvalSessions.filter((session) => session.taskId === taskId)
      : this.getState().approvalSessions;
    const latestSession = sessions[sessions.length - 1] ?? null;

    return {
      totalSessions: sessions.length,
      pendingSessions: sessions.filter(
        (session) => session.status === "pending" || session.status === "resubmitted"
      ).length,
      revisionRequestedSessions: sessions.filter(
        (session) =>
          session.status === "revision_requested" || session.status === "rejected"
      ).length,
      approvedSessions: sessions.filter((session) => session.status === "approved").length,
      latestStatus: latestSession?.status ?? null,
      historyCount: sessions.reduce((total, session) => total + session.history.length, 0)
    };
  }

  getReceipts() {
    return this.getState().receipts;
  }

  getHandoffQueue(): HandoffPayload[] {
    return this.getState().handoffQueue;
  }

  getHandoffContracts(): DepartmentHandoffContract[] {
    return this.getState().handoffContracts;
  }

  getHandoffValidations(): HandoffValidationResult[] {
    return this.getState().handoffValidations;
  }

  getHandoffContractSummary(taskId?: string): HandoffContractSummary {
    const contracts = taskId
      ? this.getState().handoffContracts.filter((item) => item.taskId === taskId)
      : this.getState().handoffContracts;
    const validations = taskId
      ? this.getState().handoffValidations.filter((item) => item.taskId === taskId)
      : this.getState().handoffValidations;

    return {
      contractsCount: contracts.length,
      validatedContractsCount: contracts.filter(
        (item) => item.validationStatus === "validated"
      ).length,
      invalidContractsCount: contracts.filter(
        (item) => item.validationStatus === "invalid"
      ).length,
      queuedContractsCount: contracts.filter(
        (item) => item.validationStatus === "queued"
      ).length,
      validationRecordsCount: validations.length
    };
  }

  getOutputs(): AgentOutputBundle {
    return this.getState().outputs;
  }

  getOutputSummary(taskId?: string): OutputSummary {
    const state = this.getState();

    if (!taskId) {
      return {
        briefsCount: state.outputs.briefs.length,
        messageDraftsCount: state.outputs.messageDrafts.length,
        channelPlansCount: state.outputs.channelPlans.length,
        salesHandoffNotesCount: state.outputs.salesHandoffNotes.length
      };
    }

    const outputs = getTaskOutputs(state, taskId);

    return {
      briefsCount: outputs.briefs.length,
      messageDraftsCount: outputs.messageDrafts.length,
      channelPlansCount: outputs.channelPlans.length,
      salesHandoffNotesCount: outputs.salesHandoffNotes.length
    };
  }

  getQueueSummary(): QueueSummaryItem[] {
    const state = this.getState();

    return [...state.taskQueue]
      .sort((left, right) => left.enqueueOrder - right.enqueueOrder)
      .map((queueItem) => {
        const task = getTaskById(state, queueItem.taskId);

        if (!task) {
          throw new Error(`Task missing for queue item: ${queueItem.taskId}`);
        }

        const outputs = getTaskOutputs(state, task.id);
        const approvalSession = getApprovalSessionByTaskId(state, task.id);

        return {
          taskId: task.id,
          title: task.title,
          priority: queueItem.priority,
          taskStatus: task.status,
          queueStatus: queueItem.queueStatus,
          nextSuggestedStep: decideNextSuggestedStep(state, task.id),
          hasPendingApprovalSession:
            approvalSession?.status === "pending" ||
            approvalSession?.status === "resubmitted",
          outputsReady:
            outputs.briefs.length > 0 &&
            outputs.messageDrafts.length > 0 &&
            outputs.channelPlans.length > 0,
          lastRoutedAt: queueItem.lastRoutedAt
        };
      });
  }

  async useTool(toolName: string, payload: ToolPayload): Promise<ToolResult> {
    return this.toolRegistry.execute(toolName, payload);
  }

  async executeToolAdapter(input: Omit<ToolAdapterInput, "createdAt">): Promise<ToolAdapterOutput> {
    const state = this.getState();
    const adapterInput: ToolAdapterInput = {
      ...input,
      createdAt: new Date().toISOString()
    };
    const output = this.toolAdapterRegistry.executeAdapter(adapterInput);

    state.toolAdapterExecutions.push({
      id: `tool-adapter-execution-${randomUUID()}`,
      adapterKey: output.adapterKey,
      taskId: adapterInput.taskId,
      action: adapterInput.action,
      status: output.status,
      summary: output.summary,
      createdAt: output.createdAt
    });

    if (adapterInput.taskId) {
      state.receipts.push(
        createExecutionReceipt({
          taskId: adapterInput.taskId,
          stepId: `tool-adapter:${adapterInput.action}`,
          toolName: output.adapterKey,
          status: output.status,
          summary: output.summary,
          eventType: "tool_adapter_execution"
        })
      );
    }

    await this.persistState();

    return output;
  }

  async intakeSupervisorCommand(input: {
    commandType: SupervisorCommand["commandType"];
    issuedBy: string;
    targetTaskId?: string;
    payload?: Record<string, unknown>;
    note?: string;
  }): Promise<SupervisorCommandIntakeResult> {
    const state = this.getState();
    const command = createSupervisorCommand(input);
    const decision = evaluateSupervisorCommand(state, command);
    let receipt = null;

    state.supervisorCommands.push(command);
    state.supervisorCommandDecisions.push(decision);

    if (decision.decision === "accepted") {
      try {
        receipt = executeSupervisorCommand(state, command);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        receipt = createSupervisorCommandReceipt({
          commandId: command.id,
          commandType: command.commandType,
          status: "failed",
          summary: `supervisor command failed: ${message}`
        });
      }

      state.supervisorCommandReceipts.push(receipt);
    }

    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : "idle";
    await this.persistState();

    return { command, decision, receipt };
  }

  async intakeAgentTask(input: {
    sourceAgentId: string;
    sourceDepartment: InterAgentIntakeContract["sourceDepartment"];
    targetDepartment: InterAgentIntakeContract["targetDepartment"];
    taskTitle: string;
    taskSummary: string;
    requestedAction: string;
    attachedOutputIds?: string[];
    priority: InterAgentIntakeContract["priority"];
    note?: string;
  }): Promise<InterAgentIntakeResult> {
    const state = this.getState();
    const contract = createInterAgentIntakeContract(input);
    const evaluation = evaluateInterAgentIntake(state, contract);

    let result: InterAgentIntakeResult;

    if (evaluation.decision === "accepted") {
      const accepted = acceptInterAgentIntake(state, contract, evaluation.reason);
      result = {
        contract,
        decision: accepted.decision,
        receipt: accepted.receipt
      };
    } else {
      const rejected = rejectInterAgentIntake(state, contract, evaluation.reason);
      result = {
        contract,
        decision: rejected.decision,
        receipt: rejected.receipt
      };
    }

    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : "idle";
    await this.persistState();

    return result;
  }

  createSalesHandoff(taskId?: string): HandoffPayload {
    const state = this.getState();
    const task =
      (taskId ? getTaskById(state, taskId) : this.getActiveTask()) ?? this.getActiveTask();

    if (!task) {
      throw new Error("No task available for sales handoff.");
    }

    return buildSalesHandoff(task, state);
  }

  async buildAndValidateHandoff(taskId: string): Promise<{
    contract: DepartmentHandoffContract;
    validation: HandoffValidationResult;
    handoff: HandoffPayload | null;
  }> {
    const state = this.getState();
    const task = getTaskById(state, taskId);

    if (!task) {
      throw new Error(`Task not found for handoff contract: ${taskId}`);
    }

    let contract = createHandoffContract(
      state,
      buildSalesHandoffContractData(task, state)
    );
    const validation = validateHandoffContract(contract, state);
    let handoff: HandoffPayload | null = null;

    if (validation.isValid) {
      contract = markContractValidated(state, contract.id);
      handoff = queueSalesHandoff(state, buildSalesHandoffPayload(contract));
      contract = markContractQueued(state, contract.id);
      this.appendHandoffEventReceipt(
        task.id,
        contract.id,
        "queued",
        "validated handoff contract queued for sales"
      );
    } else {
      contract = markContractInvalid(state, contract.id);
      markTaskBlocked(state, task.id);
      this.appendHandoffEventReceipt(
        task.id,
        contract.id,
        "invalid",
        `handoff contract invalid: ${validation.reasons.join("; ")}`
      );
    }

    state.nextSuggestedStep = state.activeTaskId
      ? decideNextSuggestedStep(state, state.activeTaskId)
      : "idle";
    await this.persistState();

    return { contract, validation, handoff };
  }

  checkPermission(action: string): PermissionResult {
    return canExecute(action);
  }

  async simulateDeniedAction(taskId?: string): Promise<{
    intendedAction: IntendedAction;
    boundaryEvaluation: BoundaryEvaluationResult;
    gate: ExecutionGateRecord;
  } | null> {
    const state = this.getState();
    const task =
      (taskId ? getTaskById(state, taskId) : this.getActiveTask()) ?? this.getActiveTask();

    if (!task) {
      return null;
    }

    const intendedAction = createIntendedAction({
      taskId: task.id,
      stepName: "request_approval",
      actionType: "unknown",
      target: "unknown_external_publish",
      description: "Simulate an unknown external publish action for boundary validation"
    });
    const boundaryEvaluation = evaluateAction(
      intendedAction,
      this.getDepartmentProfile(),
      this.getRuntimePolicy()
    );

    state.intendedActions.push(intendedAction);
    state.boundaryEvaluations.push(boundaryEvaluation);

    const gate = openExecutionGate(state, task.id, intendedAction, boundaryEvaluation);

    markTaskBlocked(state, task.id);
    state.nextSuggestedStep = decideNextSuggestedStep(state, task.id);
    this.appendBoundaryEventReceipt(task.id, intendedAction.id, "denied", "action denied by boundary policy");
    await this.persistState();

    return {
      intendedAction,
      boundaryEvaluation,
      gate
    };
  }

  async runLifecycleDemo(): Promise<LifecycleDemoResult> {
    const result = await this.runApprovalSessionDemo();

    return {
      task: result.task,
      executedSteps: result.executedSteps,
      finalState: result.finalState
    };
  }

  async runBoundaryDemo(): Promise<BoundaryDemoResult> {
    await this.reset();
    await this.bootstrap();
    await this.bootstrapAgent();

    const task = await this.createTask(
      "Launch Q2 Product Campaign",
      "Generate qualified demand for the Q2 product launch.",
      "high"
    );
    const deniedTask = await this.createTask(
      "Validate Boundary Controls",
      "Verify that unknown marketing actions are denied by policy.",
      "low"
    );

    await this.autoSelectActiveTask();

    const executedSteps: StepRunResult[] = [];

    executedSteps.push(await this.runNextAvailableStep());
    executedSteps.push(await this.runNextAvailableStep());
    executedSteps.push(await this.runNextAvailableStep());

    await this.requestRevisionOnPendingSession("Need stronger CTA");
    executedSteps.push(await this.runNextAvailableStep());

    await this.resubmitRevisionSession("Updated CTA");
    await this.approvePendingSession("Approved after boundary review");

    executedSteps.push(await this.runNextAvailableStep());

    await this.simulateDeniedAction(deniedTask.id);
    await this.autoSelectActiveTask();

    return {
      task,
      deniedTask,
      executedSteps,
      boundarySummary: this.getBoundarySummary(),
      finalState: this.getState()
    };
  }

  async runHandoffContractDemo(): Promise<HandoffContractDemoResult> {
    await this.reset();
    await this.bootstrap();
    await this.bootstrapAgent();

    const task = await this.createTask(
      "Launch Q2 Product Campaign",
      "Generate qualified demand for the Q2 product launch.",
      "high"
    );

    await this.autoSelectActiveTask();

    const executedSteps: StepRunResult[] = [];

    executedSteps.push(await this.runNextAvailableStep());
    executedSteps.push(await this.runNextAvailableStep());
    executedSteps.push(await this.runNextAvailableStep());

    await this.requestRevisionOnPendingSession("Need stronger CTA");
    executedSteps.push(await this.runNextAvailableStep());

    await this.resubmitRevisionSession("Updated CTA");
    await this.approvePendingSession("Approved after handoff review");

    executedSteps.push(await this.runNextAvailableStep());

    const invalidTask = await this.createTask(
      "Invalid Handoff Contract Demo",
      "Verify contract validation fails without approved approval state.",
      "low"
    );
    const invalidResult = await this.buildAndValidateHandoff(invalidTask.id);

    await this.autoSelectActiveTask();

    return {
      task,
      invalidTask,
      executedSteps,
      handoffContractSummary: this.getHandoffContractSummary(),
      invalidReasons: invalidResult.validation.reasons,
      finalState: this.getState()
    };
  }

  async runOperatingCycleDemo(): Promise<OperatingCycleDemoResult> {
    await this.reset();
    await this.bootstrap();
    await this.bootstrapAgent();

    await this.startCycle("Cycle 1 start");
    await this.createTask(
      "Launch Q2 Product Campaign",
      "Generate qualified demand for the Q2 product launch.",
      "high"
    );
    await this.createTask(
      "Promote Referral Program",
      "Increase referral-driven signups from existing customers.",
      "normal"
    );

    const executedSteps: StepRunResult[] = [];

    await this.autoSelectActiveTask();
    executedSteps.push(await this.runNextAvailableStep());
    executedSteps.push(await this.runNextAvailableStep());
    executedSteps.push(await this.runNextAvailableStep());

    await this.autoSelectActiveTask();
    executedSteps.push(await this.runNextAvailableStep());

    const pausedCycle = await this.pauseCycle(
      "Paused with unfinished marketing work"
    );

    const resumedAgent = new MarketingAgent();
    await resumedAgent.bootstrap();
    await resumedAgent.startCycle("Cycle 2 resume");
    const resumedCycle = await resumedAgent.resumeUnfinishedWork(
      "Resuming queue, approvals, and contracts from previous cycle"
    );

    await resumedAgent.requestRevisionOnPendingSession("Need stronger CTA");
    executedSteps.push(await resumedAgent.runNextAvailableStep());
    await resumedAgent.resubmitRevisionSession("Updated CTA");
    await resumedAgent.approvePendingSession("Approved in cycle 2");
    executedSteps.push(await resumedAgent.runNextAvailableStep());

    const completedCycle = await resumedAgent.completeCycle(
      "Cycle 2 partial completion"
    );

    const finalState = await loadState();
    this.state = finalState;

    const cycleHistory = this.getCycleHistory();
    const cycleOne =
      cycleHistory.find((cycle) => cycle.id === pausedCycle.id) ?? pausedCycle;
    const cycleTwo =
      cycleHistory.find((cycle) => cycle.id === completedCycle.id) ?? completedCycle;

    return {
      cycleOne,
      cycleTwo: {
        ...cycleTwo,
        resumedTaskIds:
          cycleTwo.resumedTaskIds.length > 0
            ? cycleTwo.resumedTaskIds
            : resumedCycle.resumedTaskIds
      },
      executedSteps,
      cycleSummary: this.getCycleSummary(),
      queueSummary: this.getQueueSummary(),
      unfinishedTaskCount: this.getState().tasks.filter(
        (task) => task.status !== "completed" && task.status !== "handed_off"
      ).length,
      finalState: this.getState()
    };
  }

  async runTemplateDemo(): Promise<TemplateDemoResult> {
    const operatingCycleDemo = await this.runOperatingCycleDemo();
    const complianceReport = await this.runTemplateComplianceCheck();

    return {
      operatingCycleDemo,
      templateContract: this.getTemplateContract(),
      complianceReport
    };
  }

  async runApprovalSessionDemo(): Promise<ApprovalSessionDemoResult> {
    await this.reset();
    await this.bootstrap();
    await this.bootstrapAgent();

    const task = await this.createTask(
      "Launch Q2 Product Campaign",
      "Generate qualified demand for the Q2 product launch.",
      "high"
    );

    await this.autoSelectActiveTask();

    const executedSteps: StepRunResult[] = [];

    executedSteps.push(await this.runNextAvailableStep());
    executedSteps.push(await this.runNextAvailableStep());
    executedSteps.push(await this.runNextAvailableStep());

    await this.requestRevisionOnPendingSession(
      "Need stronger CTA and clearer message"
    );

    executedSteps.push(await this.runNextAvailableStep());

    await this.resubmitRevisionSession("Updated CTA and messaging");
    await this.approvePendingSession("Approved after revision");

    executedSteps.push(await this.runNextAvailableStep());

    await this.autoSelectActiveTask();

    return {
      task,
      executedSteps,
      approvalSessionSummary: this.getApprovalSessionSummary(task.id),
      outputSummary: this.getOutputSummary(task.id),
      finalHandoff: this.getHandoffQueue().find((item) => item.taskId === task.id) ?? null,
      finalState: this.getState()
    };
  }

  async runQueueDemo(): Promise<QueueDemoResult> {
    await this.reset();
    await this.bootstrap();
    await this.bootstrapAgent();

    const task1 = await this.createTask(
      "Launch Q2 Product Campaign",
      "Generate qualified demand for the Q2 product launch.",
      "high"
    );
    const task2 = await this.createTask(
      "Promote Referral Program",
      "Increase referral-driven signups from existing customers.",
      "normal"
    );
    const task3 = await this.createTask(
      "Refresh Landing Page Copy",
      "Improve landing page clarity for conversion support.",
      "low"
    );

    const executedSteps: StepRunResult[] = [];

    await this.autoSelectActiveTask();
    executedSteps.push(await this.runNextAvailableStep());
    executedSteps.push(await this.runNextAvailableStep());
    executedSteps.push(await this.runNextAvailableStep());

    await this.autoSelectActiveTask();
    executedSteps.push(await this.runNextAvailableStep());

    await this.requestRevisionOnPendingSession(
      "Need stronger CTA and clearer message"
    );
    await this.autoSelectActiveTask();
    executedSteps.push(await this.runNextAvailableStep());

    await this.resubmitRevisionSession("Updated CTA and messaging");
    await this.autoSelectActiveTask();
    executedSteps.push(await this.runNextAvailableStep());

    await this.approvePendingSession("Approved after revision");
    await this.autoSelectActiveTask();
    executedSteps.push(await this.runNextAvailableStep());

    await this.autoSelectActiveTask();
    executedSteps.push(await this.runNextAvailableStep());
    await this.autoSelectActiveTask();

    const queueSummary = this.getQueueSummary();

    return {
      tasks: [task1, task2, task3],
      executedSteps,
      queueSummary,
      blockedTaskCount: queueSummary.filter((item) => item.queueStatus === "blocked").length,
      completedTaskCount: queueSummary.filter((item) => item.queueStatus === "completed").length,
      pendingApprovalSessionCount: this.getApprovalSessions().filter(
        (session) => session.status === "pending" || session.status === "resubmitted"
      ).length,
      finalActiveTaskId: this.getState().activeTaskId,
      finalState: this.getState()
    };
  }

  async runBootstrapDemo(): Promise<{
    templateDemo: TemplateDemoResult;
    bootstrapResult: AgentBootstrapResult | null;
    bootstrapSummary: ReturnType<MarketingAgent["getBootstrapSummary"]>;
    departmentProfile: DepartmentProfile;
    supportedProfileSeeds: ReturnType<typeof listSupportedDepartmentProfileSeeds>;
    latestTemplateCompliance: TemplateComplianceReport;
  }> {
    const templateDemo = await this.runTemplateDemo();

    return {
      templateDemo,
      bootstrapResult: getLatestBootstrapResult(this.getState()),
      bootstrapSummary: this.getBootstrapSummary(),
      departmentProfile: this.getDepartmentProfile(),
      supportedProfileSeeds: listSupportedDepartmentProfileSeeds(),
      latestTemplateCompliance: templateDemo.complianceReport
    };
  }

  async runSupervisorIntakeDemo(): Promise<SupervisorIntakeDemoResult> {
    await this.reset();
    await this.bootstrap();
    const bootstrapResult = await this.bootstrapAgent();

    await this.startCycle("Supervisor intake demo cycle start");

    const task1 = await this.createTask(
      "Launch Q2 Product Campaign",
      "Generate qualified demand for the Q2 product launch.",
      "high"
    );
    const task2 = await this.createTask(
      "Promote Referral Program",
      "Increase referral-driven signups from existing customers.",
      "normal"
    );

    await this.autoSelectActiveTask();

    const setupSteps: StepRunResult[] = [];
    setupSteps.push(await this.runNextAvailableStep());
    setupSteps.push(await this.runNextAvailableStep());
    setupSteps.push(await this.runNextAvailableStep());

    const supervisorResults: SupervisorCommandIntakeResult[] = [];

    supervisorResults.push(
      await this.intakeSupervisorCommand({
        commandType: "request_status_refresh",
        issuedBy: "supervisor_mock",
        note: "Refresh status before approval review"
      })
    );

    supervisorResults.push(
      await this.intakeSupervisorCommand({
        commandType: "approve_pending_session",
        issuedBy: "supervisor_mock",
        note: "Approved by supervisor intake demo"
      })
    );

    supervisorResults.push(
      await this.intakeSupervisorCommand({
        commandType: "prioritize_task",
        issuedBy: "supervisor_mock",
        targetTaskId: task2.id,
        note: "Promote referral program follow-up"
      })
    );

    supervisorResults.push(
      await this.intakeSupervisorCommand({
        commandType: "pause_cycle",
        issuedBy: "supervisor_mock",
        note: "Pause after approval command"
      })
    );

    supervisorResults.push(
      await this.intakeSupervisorCommand({
        commandType: "resume_cycle",
        issuedBy: "supervisor_mock",
        note: "Resume unfinished work after pause"
      })
    );

    supervisorResults.push(
      await this.intakeSupervisorCommand({
        commandType: "unknown_command",
        issuedBy: "supervisor_mock",
        note: "Reject unknown supervisor command"
      })
    );

    await this.autoSelectActiveTask();
    await this.runTemplateComplianceCheck();

    return {
      bootstrapResult,
      bootstrapSummary: this.getBootstrapSummary(),
      departmentProfile: this.getDepartmentProfile(),
      supportedProfileSeeds: listSupportedDepartmentProfileSeeds(),
      setupSteps,
      supervisorResults,
      supervisorSummary: this.getSupervisorCommandSummary(),
      statusContract: this.getAgentStatusContract(),
      cycleSummary: this.getCycleSummary(),
      queueSummary: this.getQueueSummary(),
      latestTemplateCompliance: this.getTemplateComplianceReport()
    };
  }

  async runInterAgentIntakeDemo(): Promise<InterAgentIntakeDemoResult> {
    const supervisorDemo = await this.runSupervisorIntakeDemo();

    const intakeResults: InterAgentIntakeResult[] = [];

    intakeResults.push(
      await this.intakeAgentTask({
        sourceAgentId: "sales-agent-v1",
        sourceDepartment: "sales",
        targetDepartment: "marketing",
        taskTitle: "Create Q3 Follow-Up Campaign",
        taskSummary: "Sales needs a follow-up campaign for qualified leads from the Q3 pipeline.",
        requestedAction: "Prepare a follow-up nurture campaign for late-stage leads",
        attachedOutputIds: ["sales-brief-001"],
        priority: "high",
        note: "Handing this to marketing for campaign planning"
      })
    );

    intakeResults.push(
      await this.intakeAgentTask({
        sourceAgentId: "operations-agent-v1",
        sourceDepartment: "operations",
        targetDepartment: "finance",
        taskTitle: "",
        taskSummary: "This intake should fail because the target department is not marketing.",
        requestedAction: "Review intake validation mismatch",
        attachedOutputIds: [],
        priority: "normal",
        note: "Rejected intake example"
      })
    );

    await this.runTemplateComplianceCheck();

    return {
      supervisorDemo,
      intakeResults,
      intakeSummary: this.getInterAgentIntakeSummary(),
      statusContract: this.getAgentStatusContract(),
      cycleSummary: this.getCycleSummary(),
      queueSummary: this.getQueueSummary(),
      latestTemplateCompliance: this.getTemplateComplianceReport()
    };
  }

  async runToolAdapterDemo(): Promise<ToolAdapterDemoResult> {
    const interAgentDemo = await this.runInterAgentIntakeDemo();
    const adapterTaskId =
      interAgentDemo.intakeResults.find((item) => item.receipt.createdTaskId)?.receipt
        .createdTaskId ?? this.getState().tasks[0]?.id;
    const adapterExecutions: ToolAdapterOutput[] = [];

    adapterExecutions.push(
      await this.executeToolAdapter({
        adapterKey: "file",
        taskId: adapterTaskId,
        action: "write_brief",
        payload: {
          artifact: "campaign_brief",
          source: "tool_adapter_demo"
        }
      })
    );
    adapterExecutions.push(
      await this.executeToolAdapter({
        adapterKey: "notify",
        taskId: adapterTaskId,
        action: "notify_review_ready",
        payload: {
          channel: "internal_review"
        }
      })
    );
    adapterExecutions.push(
      await this.executeToolAdapter({
        adapterKey: "schedule",
        taskId: adapterTaskId,
        action: "reserve_campaign_window",
        payload: {
          window: "next_week"
        }
      })
    );
    adapterExecutions.push(
      await this.executeToolAdapter({
        adapterKey: "file",
        taskId: adapterTaskId,
        action: "unsupported_action",
        payload: {
          source: "failure_path"
        }
      })
    );

    const latestTemplateCompliance = await this.runTemplateComplianceCheck();

    return {
      interAgentDemo,
      registeredAdapters: this.getToolAdapters(),
      adapterExecutions,
      toolAdapterSummary: this.getToolAdapterExecutionSummary(),
      latestTemplateCompliance
    };
  }

  async runCapabilityManifestDemo(): Promise<{
    toolAdapterDemo: ToolAdapterDemoResult;
    capabilityManifest: CapabilityManifest;
    capabilityManifestSummary: ReturnType<
      MarketingAgent["getCapabilityManifestSummary"]
    >;
    latestTemplateCompliance: TemplateComplianceReport;
  }> {
    const toolAdapterDemo = await this.runToolAdapterDemo();
    const manifest = this.getCapabilityManifest();

    this.getState().lastCapabilityManifest = manifest;
    await this.persistState();

    return {
      toolAdapterDemo,
      capabilityManifest: manifest,
      capabilityManifestSummary: this.getCapabilityManifestSummary(),
      latestTemplateCompliance: toolAdapterDemo.latestTemplateCompliance
    };
  }

  async runRuntimePolicyDemo(): Promise<{
    capabilityManifestDemo: Awaited<
      ReturnType<MarketingAgent["runCapabilityManifestDemo"]>
    >;
    runtimePolicy: RuntimePolicyContract;
    runtimePolicySummary: RuntimePolicySummary;
    latestTemplateCompliance: TemplateComplianceReport;
  }> {
    const capabilityManifestDemo = await this.runCapabilityManifestDemo();
    const runtimePolicy = this.getRuntimePolicy();
    const runtimePolicySummary = this.getRuntimePolicySummary();

    this.getState().activeRuntimePolicy = runtimePolicy;
    this.getState().lastRuntimePolicySummary = runtimePolicySummary;
    await this.persistState();

    return {
      capabilityManifestDemo,
      runtimePolicy,
      runtimePolicySummary,
      latestTemplateCompliance: capabilityManifestDemo.latestTemplateCompliance
    };
  }

  async runCloneReadinessDemo(): Promise<{
    runtimePolicyDemo: Awaited<ReturnType<MarketingAgent["runRuntimePolicyDemo"]>>;
    cloneReadinessContract: CloneReadinessContract;
    cloneReadinessSummary: ReturnType<
      MarketingAgent["getCloneReadinessSummary"]
    >;
    latestTemplateCompliance: TemplateComplianceReport;
  }> {
    const runtimePolicyDemo = await this.runRuntimePolicyDemo();
    const cloneReadinessContract = this.getCloneReadinessContract();

    this.getState().lastCloneReadinessReport = cloneReadinessContract;
    await this.persistState();

    return {
      runtimePolicyDemo,
      cloneReadinessContract,
      cloneReadinessSummary: this.getCloneReadinessSummary(),
      latestTemplateCompliance: runtimePolicyDemo.latestTemplateCompliance
    };
  }

  async runReleaseContractDemo(): Promise<{
    cloneReadinessDemo: Awaited<ReturnType<MarketingAgent["runCloneReadinessDemo"]>>;
    releaseContract: ReleaseContract;
    releaseSummary: ReturnType<MarketingAgent["getReleaseSummary"]>;
    latestTemplateCompliance: TemplateComplianceReport;
  }> {
    const cloneReadinessDemo = await this.runCloneReadinessDemo();
    const releaseContract = this.getReleaseContract();

    this.getState().lastReleaseContract = releaseContract;
    await this.persistState();

    return {
      cloneReadinessDemo,
      releaseContract,
      releaseSummary: this.getReleaseSummary(),
      latestTemplateCompliance: cloneReadinessDemo.latestTemplateCompliance
    };
  }

  async runStatusContractDemo(): Promise<{
    bootstrapDemo: Awaited<ReturnType<MarketingAgent["runBootstrapDemo"]>>;
    statusContract: AgentStatusContract;
  }> {
    const bootstrapDemo = await this.runBootstrapDemo();

    return {
      bootstrapDemo,
      statusContract: this.getAgentStatusContract()
    };
  }
}
