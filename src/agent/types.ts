export type AgentDepartment =
  | "marketing"
  | "sales"
  | "finance"
  | "operations"
  | "general_affairs";

export type DepartmentName = AgentDepartment;

export type AgentCapabilityKey =
  | "persistent_state"
  | "task_lifecycle"
  | "work_outputs"
  | "approval_session"
  | "task_queue"
  | "action_boundary"
  | "handoff_contract"
  | "operating_cycle_memory";

export interface AgentTemplateRequirement {
  key: string;
  description: string;
  required: boolean;
}

export interface DepartmentProfile {
  id: string;
  department: AgentDepartment;
  displayName: string;
  defaultHandoffTarget: AgentDepartment;
  capabilityPreset: AgentCapabilityKey[];
  requiredOutputTypes: string[];
  approvalPolicyPreset: {
    approvalActionTypes: string[];
    deniedActionTypes: string[];
  };
  outputPreset: {
    briefTitlePrefix: string;
    defaultChannels: string[];
    defaultCallToAction: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AgentBootstrapConfig {
  agentId: string;
  department: AgentDepartment;
  profileId: string;
  enableCycleMemory: boolean;
  enableQueue: boolean;
  enableBoundary: boolean;
  enableHandoffContract: boolean;
  enableTemplateCompliance: boolean;
  bootstrapNote?: string;
  createdAt: string;
}

export interface AgentBootstrapResult {
  agentId: string;
  department: AgentDepartment;
  profileId: string;
  loadedCapabilities: AgentCapabilityKey[];
  enabledFeatures: string[];
  bootstrapSummary: string;
  createdAt: string;
}

export type MarketingTaskStatus =
  | "queued"
  | "in_progress"
  | "waiting_approval"
  | "revision_requested"
  | "blocked"
  | "rejected"
  | "approved"
  | "completed"
  | "handed_off";

export type MarketingStepStatus = "pending" | "running" | "done" | "blocked";

export type ApprovalDecisionStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "revision_requested"
  | "resubmitted";

export type ApprovalStatus = ApprovalDecisionStatus;

export type OutputStatus = "draft" | "ready";

export type TaskQueuePriority = "high" | "normal" | "low";

export type TaskQueueStatus = "queued" | "active" | "blocked" | "completed";

export type StepName =
  | "define_campaign_goal"
  | "prepare_campaign_brief"
  | "request_approval"
  | "revise_campaign_outputs"
  | "handoff_to_sales";

export type PlannerSuggestion =
  | StepName
  | "waiting_for_approval"
  | "idle_for_review"
  | "completed"
  | "idle";

export type ActionType =
  | "internal_planning"
  | "internal_content_preparation"
  | "approval_submission"
  | "internal_revision"
  | "cross_department_handoff"
  | "unknown";

export type ActionRiskLevel = "low" | "medium" | "high";

export type ActionBoundaryDecision =
  | "allowed"
  | "approval_required"
  | "denied";

export type HandoffContractStatus =
  | "draft"
  | "validated"
  | "invalid"
  | "queued"
  | "consumed";

export type OperatingCycleStatus = "running" | "paused" | "completed";

export type AgentReadinessStatus =
  | "idle"
  | "runnable"
  | "blocked"
  | "waiting_approval"
  | "handoff_ready"
  | "degraded";

export type AgentHealthStatus = "healthy" | "attention_needed" | "blocked";

export type CapabilitySupportLevel = "enabled" | "disabled" | "mock" | "partial";

export type AgentCapabilityCategory =
  | "state"
  | "lifecycle"
  | "output"
  | "approval"
  | "queue"
  | "boundary"
  | "handoff"
  | "cycle"
  | "template"
  | "bootstrap"
  | "status"
  | "supervisor"
  | "intake"
  | "tooling";

export type RuntimePolicySupportLevel = "strict" | "permissive" | "mixed";

export type SupervisorCommandType =
  | "pause_cycle"
  | "resume_cycle"
  | "request_status_refresh"
  | "approve_pending_session"
  | "prioritize_task"
  | "unknown_command";

export type SupervisorCommandStatus =
  | "accepted"
  | "rejected"
  | "executed"
  | "failed";

export interface MarketingTask {
  id: string;
  title: string;
  goal: string;
  status: MarketingTaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TaskQueueItem {
  taskId: string;
  priority: TaskQueuePriority;
  queueStatus: TaskQueueStatus;
  enqueueOrder: number;
  lastRoutedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QueueSelectionResult {
  selectedTaskId: string | null;
  reason:
    | "kept_current_active"
    | "switched_to_next_runnable_task"
    | "no_runnable_task";
  skippedTaskIds: string[];
}

export interface IntendedAction {
  id: string;
  taskId: string;
  stepId?: string;
  stepName: StepName;
  actionType: ActionType;
  target: string;
  description: string;
  createdAt: string;
}

export interface BoundaryEvaluationResult {
  id: string;
  taskId: string;
  stepId?: string;
  intendedActionId: string;
  actionType: ActionType;
  riskLevel: ActionRiskLevel;
  decision: ActionBoundaryDecision;
  reason: string;
  reviewerRequired?: boolean;
  createdAt: string;
}

export interface ExecutionGateRecord {
  id: string;
  taskId: string;
  intendedActionId: string;
  decision: ActionBoundaryDecision;
  status: "open" | "approved" | "denied" | "bypassed" | "completed";
  reason: string;
  linkedApprovalSessionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingStep {
  id: string;
  taskId: string;
  name: StepName;
  status: MarketingStepStatus;
  requiresApproval: boolean;
  outputSummary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalDecisionRecord {
  id: string;
  sessionId: string;
  taskId: string;
  action: string;
  reviewer: string;
  decisionStatus: ApprovalDecisionStatus;
  note: string;
  createdAt: string;
}

export interface ApprovalSession {
  id: string;
  taskId: string;
  action: string;
  status: ApprovalDecisionStatus;
  requestSummary: string;
  requestedBy: string;
  currentRound: number;
  latestNote: string;
  history: ApprovalDecisionRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalItem {
  id: string;
  sessionId: string;
  taskId: string;
  action: string;
  status: ApprovalStatus;
  createdAt: string;
  decidedAt?: string;
}

export interface ExecutionReceipt {
  receiptId: string;
  taskId: string;
  stepId: string;
  toolName?: string;
  status: string;
  summary: string;
  eventType?: string;
  createdAt: string;
}

export interface CampaignBrief {
  id: string;
  taskId: string;
  title: string;
  campaignGoal: string;
  targetAudience: string;
  keyMessage: string;
  callToAction: string;
  status: OutputStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignMessageDraft {
  id: string;
  taskId: string;
  title: string;
  channel: string;
  subjectOrHook: string;
  body: string;
  callToAction: string;
  status: OutputStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ChannelPlan {
  id: string;
  taskId: string;
  channels: string[];
  postingSequence: string[];
  budgetNote: string;
  ownerDepartment: "marketing";
  status: OutputStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SalesHandoffNote {
  id: string;
  taskId: string;
  summary: string;
  targetAudience: string;
  recommendedSalesAction: string;
  leadAngle: string;
  attachedOutputIds: string[];
  status: OutputStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AgentOutputBundle {
  briefs: CampaignBrief[];
  messageDrafts: CampaignMessageDraft[];
  channelPlans: ChannelPlan[];
  salesHandoffNotes: SalesHandoffNote[];
}

export interface HandoffPayload {
  contractId: string;
  taskId: string;
  taskTitle: string;
  fromDepartment: AgentDepartment;
  toDepartment: AgentDepartment;
  taskSummary: string;
  recommendedNextAction: string;
  attachedOutputIds: string[];
  validationStatus: Extract<HandoffContractStatus, "queued">;
  createdAt: string;
}

export interface HandoffValidationResult {
  id: string;
  contractId: string;
  taskId: string;
  isValid: boolean;
  reasons: string[];
  checkedAt: string;
}

export interface DepartmentHandoffContract {
  id: string;
  contractType: "marketing_to_sales_handoff";
  fromDepartment: AgentDepartment;
  toDepartment: AgentDepartment;
  taskId: string;
  taskTitle: string;
  taskSummary: string;
  recommendedNextAction: string;
  attachedOutputIds: string[];
  approvalSessionId?: string;
  approvalStatus?: ApprovalDecisionStatus;
  validationStatus: HandoffContractStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CycleSnapshot {
  cycleId: string;
  capturedAt: string;
  activeTaskId: string | null;
  queueSummary: {
    total: number;
    queued: number;
    active: number;
    blocked: number;
    completed: number;
  };
  taskIds: string[];
  pendingApprovalSessionIds: string[];
  openExecutionGateIds: string[];
  queuedHandoffContractIds: string[];
  outputCounts: {
    briefs: number;
    messageDrafts: number;
    channelPlans: number;
    salesHandoffNotes: number;
  };
}

export interface OperatingCycle {
  id: string;
  cycleNumber: number;
  status: OperatingCycleStatus;
  startedAt: string;
  endedAt?: string;
  resumeFromCycleId?: string;
  openingSnapshot: CycleSnapshot;
  closingSnapshot?: CycleSnapshot;
  summary: string;
  createdTaskIds: string[];
  resumedTaskIds: string[];
  completedTaskIds: string[];
  notes: string[];
  updatedAt: string;
}

export interface AgentTemplateContract {
  id: string;
  templateName: string;
  version: string;
  department: AgentDepartment | "generic";
  requiredStateFields: string[];
  requiredCapabilities: AgentCapabilityKey[];
  requiredMethods: string[];
  requiredHandoffSupport: string[];
  requiredBoundarySupport: string[];
  requiredCycleSupport: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TemplateComplianceItem {
  key: string;
  category: "state" | "capability" | "method" | "support";
  passed: boolean;
  detail: string;
}

export interface TemplateComplianceReport {
  templateId: string;
  agentId: string;
  department: AgentDepartment;
  overallPassed: boolean;
  checkedAt: string;
  items: TemplateComplianceItem[];
}

export interface SupervisorCommand {
  id: string;
  commandType: SupervisorCommandType;
  issuedBy: string;
  targetTaskId?: string;
  payload?: Record<string, unknown>;
  note?: string;
  createdAt: string;
}

export interface SupervisorCommandDecision {
  id: string;
  commandId: string;
  decision: Extract<SupervisorCommandStatus, "accepted" | "rejected">;
  reason: string;
  createdAt: string;
}

export interface SupervisorCommandReceipt {
  id: string;
  commandId: string;
  commandType: SupervisorCommandType;
  status: Extract<SupervisorCommandStatus, "executed" | "failed">;
  summary: string;
  createdAt: string;
}

export interface SupervisorCommandSummary {
  totalCommands: number;
  acceptedCommands: number;
  rejectedCommands: number;
  executedCommands: number;
  failedCommands: number;
}

export type InterAgentIntakeStatus = "accepted" | "rejected" | "converted";

export type ToolAdapterKey = "file" | "notify" | "schedule";

export type ToolAdapterExecutionStatus = "success" | "failed";

export interface InterAgentIntakeContract {
  id: string;
  sourceAgentId: string;
  sourceDepartment: AgentDepartment;
  targetDepartment: AgentDepartment;
  taskTitle: string;
  taskSummary: string;
  requestedAction: string;
  attachedOutputIds: string[];
  priority: TaskQueuePriority;
  note?: string;
  createdAt: string;
}

export interface InterAgentIntakeDecision {
  id: string;
  intakeContractId: string;
  decision: Extract<InterAgentIntakeStatus, "accepted" | "rejected">;
  reason: string;
  createdAt: string;
}

export interface InterAgentIntakeReceipt {
  id: string;
  intakeContractId: string;
  status: Extract<InterAgentIntakeStatus, "converted" | "rejected"> | "failed";
  createdTaskId?: string;
  summary: string;
  createdAt: string;
}

export interface InterAgentIntakeSummary {
  totalIntakes: number;
  acceptedIntakes: number;
  rejectedIntakes: number;
  convertedIntakes: number;
}

export interface ToolAdapterInput {
  adapterKey: ToolAdapterKey;
  taskId?: string;
  action: string;
  payload?: Record<string, unknown>;
  createdAt: string;
}

export interface ToolAdapterOutput {
  adapterKey: ToolAdapterKey;
  status: ToolAdapterExecutionStatus;
  summary: string;
  result?: Record<string, unknown>;
  createdAt: string;
}

export interface ToolAdapterContract {
  key: ToolAdapterKey;
  displayName: string;
  description: string;
  supportedActions: string[];
}

export interface ToolAdapterExecutionRecord {
  id: string;
  adapterKey: ToolAdapterKey;
  taskId?: string;
  action: string;
  status: ToolAdapterExecutionStatus;
  summary: string;
  createdAt: string;
}

export interface ToolAdapterExecutionSummary {
  totalExecutions: number;
  successExecutions: number;
  failedExecutions: number;
  adaptersRegistered: number;
}

export interface CapabilityManifestItem {
  key: string;
  category: AgentCapabilityCategory;
  supportLevel: CapabilitySupportLevel;
  enabled: boolean;
  mockBacked: boolean;
  supervisorAccessible: boolean;
  summary: string;
}

export interface CapabilityManifest {
  agentId: string;
  department: AgentDepartment;
  templateVersion?: string;
  profileId?: string;
  totalCapabilities: number;
  enabledCapabilities: number;
  mockCapabilities: number;
  supervisorAccessibleCapabilities: number;
  generatedAt: string;
  items: CapabilityManifestItem[];
  summaryLine: string;
}

export interface RuntimePolicyContract {
  id: string;
  policyName: string;
  version: string;
  department: AgentDepartment;
  supportLevel: RuntimePolicySupportLevel;
  approvalRequiredActionTypes: string[];
  deniedActionTypes: string[];
  allowedSupervisorCommands: string[];
  allowedIntakeSourceDepartments: string[];
  allowedIntakeTargetDepartment: string;
  defaultHandoffTarget: string;
  allowedToolAdapters: string[];
  notes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RuntimePolicySummary {
  policyId: string;
  policyName: string;
  version: string;
  department: AgentDepartment;
  supportLevel: RuntimePolicySupportLevel;
  approvalRequiredCount: number;
  deniedActionCount: number;
  allowedSupervisorCommandCount: number;
  allowedIntakeSourceCount: number;
  allowedToolAdapterCount: number;
  summaryLine: string;
}

export type CloneReadinessStatus = "ready" | "mostly_ready" | "not_ready";

export interface CloneReadinessItem {
  key: string;
  category:
    | "reusable_foundation"
    | "marketing_specific"
    | "required_clone_step";
  summary: string;
  actionRequired: boolean;
}

export interface CloneReadinessContract {
  agentId: string;
  department: AgentDepartment;
  templateVersion?: string;
  readinessStatus: CloneReadinessStatus;
  reusableFoundationCount: number;
  marketingSpecificCount: number;
  requiredCloneStepCount: number;
  checkedAt: string;
  items: CloneReadinessItem[];
  summaryLine: string;
}

export type ReleaseReadinessStatus = "ready" | "mostly_ready" | "not_ready";

export interface ReleaseContractItem {
  key: string;
  category:
    | "release_scope"
    | "included_capability"
    | "mock_feature"
    | "known_limit";
  summary: string;
}

export interface ReleaseContract {
  agentId: string;
  department: AgentDepartment;
  releaseVersion: string;
  templateVersion?: string;
  readinessStatus: ReleaseReadinessStatus;
  releaseScopeSummary: string;
  includedCapabilityCount: number;
  mockFeatureCount: number;
  knownLimitCount: number;
  checkedAt: string;
  items: ReleaseContractItem[];
  summaryLine: string;
}

export interface AgentQueueStatusSummary {
  total: number;
  queued: number;
  active: number;
  blocked: number;
  completed: number;
}

export interface AgentTaskStatusSummary {
  total: number;
  queued: number;
  inProgress: number;
  waitingApproval: number;
  approved: number;
  completed: number;
  handedOff: number;
}

export interface AgentApprovalStatusSummary {
  totalSessions: number;
  pending: number;
  revisionRequested: number;
  approved: number;
  rejected: number;
  resubmitted: number;
}

export interface AgentBoundaryStatusSummary {
  totalIntendedActions: number;
  totalEvaluations: number;
  allowed: number;
  approvalRequired: number;
  denied: number;
  openGates: number;
}

export interface AgentHandoffStatusSummary {
  totalContracts: number;
  validated: number;
  invalid: number;
  queued: number;
  totalQueueItems: number;
}

export interface AgentOutputStatusSummary {
  briefs: number;
  messageDrafts: number;
  channelPlans: number;
  salesHandoffNotes: number;
}

export interface AgentCycleStatusSummary {
  totalCycles: number;
  running: number;
  paused: number;
  completed: number;
  currentCycleId: string | null;
  latestCycleNumber: number;
}

export interface AgentStatusContract {
  agentId: string;
  templateId?: string;
  templateVersion?: string;
  department: AgentDepartment;
  displayName: string;
  profileId?: string;
  bootstrapEnabledFeatures: string[];
  readinessStatus: AgentReadinessStatus;
  healthStatus: AgentHealthStatus;
  activeTaskId: string | null;
  activeTaskTitle?: string;
  nextSuggestedStep?: string;
  blockingReason?: string;
  queue: AgentQueueStatusSummary;
  tasks: AgentTaskStatusSummary;
  approvals: AgentApprovalStatusSummary;
  boundary: AgentBoundaryStatusSummary;
  handoff: AgentHandoffStatusSummary;
  outputs: AgentOutputStatusSummary;
  cycles: AgentCycleStatusSummary;
  updatedAt: string;
  statusSummaryLine: string;
}

export type ContentQueueStatus =
  | "drafted"
  | "queued"
  | "ready_for_review"
  | "scheduled";

export interface ContentItem {
  contentItemId: string;
  contentTopic: string;
  contentAngle: string;
  platformTarget: string;
  postDraftSummary: string;
  queueStatus: ContentQueueStatus;
  publishPriority: "low" | "normal" | "high";
  createdAtLabel: string;
}

export type MarketingPlatformTarget =
  | "facebook_page"
  | "instagram_business"
  | "email";

export type ContentGoal =
  | "awareness"
  | "inquiry_generation"
  | "engagement"
  | "promotion";

export interface ContentPlan {
  contentPlanId: string;
  campaignTheme: string;
  audienceIntent: string;
  contentGoal: ContentGoal;
  primaryMessage: string;
  platformTargets: MarketingPlatformTarget[];
  suggestedContentAngles: string[];
  plannedAtLabel: string;
}

export type ContentCTAType =
  | "comment_prompt"
  | "dm_prompt"
  | "inquiry_prompt"
  | "limited_offer_prompt";

export type ContentCTAIntent =
  | "ask_question"
  | "start_inquiry"
  | "claim_offer"
  | "drive_engagement";

export interface ContentCTA {
  ctaId: string;
  ctaType: ContentCTAType;
  ctaText: string;
  ctaIntent: ContentCTAIntent;
  destinationHint: string;
  createdAtLabel: string;
}

export type ContentDraftStatus =
  | "drafted"
  | "ready_for_review"
  | "queued"
  | "scheduled";

export interface ContentDraft {
  contentDraftId: string;
  contentPlanId: string;
  ctaId: string;
  headline: string;
  hookLine: string;
  bodySummary: string;
  callToAction: string;
  visualDirection: string;
  platformTarget: MarketingPlatformTarget;
  draftStatus: ContentDraftStatus;
  createdAtLabel: string;
}

export interface MarketingReadinessSummary {
  contentPlanningReady: boolean;
  ctaReady: boolean;
  draftingReady: boolean;
  postingQueueReady: boolean;
  calendarReady: boolean;
  publishCandidateReady: boolean;
  inquiryGenerationReady: boolean;
  generatedAtLabel: string;
  summaryLine: string;
}

export type PostingQueueStatus =
  | "queued"
  | "scheduled"
  | "ready_for_publish"
  | "blocked";

export type PostingQueuePriority = "low" | "normal" | "high";

export interface PostingQueueItem {
  queueItemId: string;
  contentDraftId: string;
  platformTarget: MarketingPlatformTarget;
  scheduledLabel: string;
  queuePriority: PostingQueuePriority;
  queueStatus: PostingQueueStatus;
  queuedAtLabel: string;
}

export interface ContentCalendarSummary {
  totalPlannedItems: number;
  totalQueuedItems: number;
  totalReadyForReview: number;
  totalScheduledItems: number;
  primaryPlatforms: MarketingPlatformTarget[];
  topCampaignTheme: string;
}

export type PublishReadiness =
  | "not_ready"
  | "review_needed"
  | "ready_for_publish";

export type ApprovalHint =
  | "manual_review_recommended"
  | "ready_for_approval"
  | "blocked_by_missing_copy";

export interface PublishCandidate {
  publishCandidateId: string;
  contentDraftId: string;
  platformTarget: MarketingPlatformTarget;
  publishReadiness: PublishReadiness;
  publishReasonSummary: string;
  approvalHint: ApprovalHint;
  createdAtLabel: string;
}

export type AutoPublishSelectionStatus = "selected" | "blocked";

export interface AutoPublishRecord {
  autoPublishId: string;
  selectedQueueItemId: string | null;
  contentDraftId: string | null;
  platformTarget: MarketingPlatformTarget | null;
  selectionStatus: AutoPublishSelectionStatus;
  selectionReason: string;
  selectedAtLabel: string;
}

export type PublishExecutionMode = "auto_publish_execute";

export type PublishExecutionStatus = "prepared" | "executed" | "blocked";

export interface PublishExecutionRecord {
  publishExecutionId: string;
  contentDraftId: string;
  platformTarget: MarketingPlatformTarget;
  executionMode: PublishExecutionMode;
  executionStatus: PublishExecutionStatus;
  executionSummary: string;
  executedAtLabel: string;
}

export type PublishReceiptStatus = "recorded" | "delivered_to_frontline" | "blocked";

export interface PublishReceipt {
  publishReceiptId: string;
  publishExecutionId: string;
  receiptStatus: PublishReceiptStatus;
  receiptSummary: string;
  recordedAtLabel: string;
}

export interface MarketingContentStrengtheningDemoResult {
  contentPlan: ContentPlan;
  contentCTA: ContentCTA;
  contentDraft: ContentDraft;
  queueItem: PostingQueueItem;
  contentPlanSummary: string;
  ctaSummary: string;
  contentDraftSummary: string;
  postingSummary: string;
  contentCalendarSummary: ContentCalendarSummary;
  weeklyPostingSummary: string;
  publishCandidate: PublishCandidate;
  publishCandidateSummary: string;
  marketingReadinessSummary: MarketingReadinessSummary;
}

export interface MarketingAutoPublishDemoResult {
  autoPublish: AutoPublishRecord;
  publishExecution: PublishExecutionRecord;
  publishReceipt: PublishReceipt;
  autoPublishSummary: string;
}

export interface MarketingAgentState {
  agentId: string;
  department: "marketing";
  tasks: MarketingTask[];
  taskQueue: TaskQueueItem[];
  activeTaskId: string | null;
  queueCursor: number;
  steps: MarketingStep[];
  intendedActions: IntendedAction[];
  boundaryEvaluations: BoundaryEvaluationResult[];
  executionGates: ExecutionGateRecord[];
  approvals: ApprovalItem[];
  approvalSessions: ApprovalSession[];
  approvalHistory: ApprovalDecisionRecord[];
  receipts: ExecutionReceipt[];
  outputs: AgentOutputBundle;
  handoffContracts: DepartmentHandoffContract[];
  handoffValidations: HandoffValidationResult[];
  currentCycleId: string | null;
  operatingCycles: OperatingCycle[];
  cycleSnapshots: CycleSnapshot[];
  templateComplianceReports: TemplateComplianceReport[];
  bootstrapConfig: AgentBootstrapConfig | null;
  bootstrapHistory: AgentBootstrapResult[];
  activeDepartmentProfile: DepartmentProfile | null;
  activeRuntimePolicy: RuntimePolicyContract | null;
  lastRuntimePolicySummary: RuntimePolicySummary | null;
  supervisorCommands: SupervisorCommand[];
  supervisorCommandDecisions: SupervisorCommandDecision[];
  supervisorCommandReceipts: SupervisorCommandReceipt[];
  interAgentIntakeContracts: InterAgentIntakeContract[];
  interAgentIntakeDecisions: InterAgentIntakeDecision[];
  interAgentIntakeReceipts: InterAgentIntakeReceipt[];
  toolAdapterExecutions: ToolAdapterExecutionRecord[];
  lastCapabilityManifest: CapabilityManifest | null;
  lastCloneReadinessReport: CloneReadinessContract | null;
  lastReleaseContract: ReleaseContract | null;
  currentTask: string | null;
  lastCompletedStep: string | null;
  nextSuggestedStep: PlannerSuggestion | null;
  pendingApprovals: string[];
  handoffQueue: HandoffPayload[];
  contentPlanHistory: ContentPlan[];
  contentCTAHistory: ContentCTA[];
  contentDraftHistory: ContentDraft[];
  contentQueue: PostingQueueItem[];
  autoPublishHistory: AutoPublishRecord[];
  publishExecutionHistory: PublishExecutionRecord[];
  publishReceiptHistory: PublishReceipt[];
  lastContentPlan: ContentPlan | null;
  lastContentDraft: ContentDraft | null;
  lastPostingSummary: string | null;
  lastContentCalendarSummary: ContentCalendarSummary | null;
  lastPublishCandidateSummary: PublishCandidate | null;
  lastMarketingReadinessSummary: MarketingReadinessSummary | null;
  lastAutoPublishSummary: string | null;
  updatedAt: string;
}

export interface ToolResult {
  toolName: string;
  ok: boolean;
  message: string;
  data: Record<string, unknown>;
  executedAt: string;
}

export type ToolPayload = Record<string, unknown>;

export type ToolHandler = (payload: ToolPayload) => Promise<ToolResult>;

export interface PermissionResult {
  action: string;
  requiresApproval: boolean;
  reason: string;
}

export interface OutputSummary {
  briefsCount: number;
  messageDraftsCount: number;
  channelPlansCount: number;
  salesHandoffNotesCount: number;
}

export interface ApprovalSessionSummary {
  totalSessions: number;
  pendingSessions: number;
  revisionRequestedSessions: number;
  approvedSessions: number;
  latestStatus: ApprovalDecisionStatus | null;
  historyCount: number;
}

export interface QueueSummaryItem {
  taskId: string;
  title: string;
  priority: TaskQueuePriority;
  taskStatus: MarketingTaskStatus;
  queueStatus: TaskQueueStatus;
  nextSuggestedStep: PlannerSuggestion;
  hasPendingApprovalSession: boolean;
  outputsReady: boolean;
  lastRoutedAt?: string;
}

export interface BoundarySummary {
  intendedActionsCount: number;
  boundaryEvaluationsCount: number;
  openGatesCount: number;
  deniedActionsCount: number;
  approvalRequiredActionsCount: number;
  allowedActionsCount: number;
}

export interface HandoffContractSummary {
  contractsCount: number;
  validatedContractsCount: number;
  invalidContractsCount: number;
  queuedContractsCount: number;
  validationRecordsCount: number;
}

export interface OperatingCycleSummary {
  currentCycleId: string | null;
  totalCycles: number;
  runningCycles: number;
  pausedCycles: number;
  completedCycles: number;
  latestCycleNumber: number;
  unfinishedTaskCount: number;
}

export interface StepRunResult {
  plannedStep: PlannerSuggestion;
  executedStep: StepName | null;
  receipt: ExecutionReceipt | null;
  taskStatus: MarketingTaskStatus | null;
}

export interface LifecycleDemoResult {
  task: MarketingTask;
  executedSteps: StepRunResult[];
  finalState: MarketingAgentState;
}

export interface ApprovalSessionDemoResult {
  task: MarketingTask;
  executedSteps: StepRunResult[];
  approvalSessionSummary: ApprovalSessionSummary;
  outputSummary: OutputSummary;
  finalHandoff: HandoffPayload | null;
  finalState: MarketingAgentState;
}

export interface QueueDemoResult {
  tasks: MarketingTask[];
  executedSteps: StepRunResult[];
  queueSummary: QueueSummaryItem[];
  blockedTaskCount: number;
  completedTaskCount: number;
  pendingApprovalSessionCount: number;
  finalActiveTaskId: string | null;
  finalState: MarketingAgentState;
}

export interface BoundaryDemoResult {
  task: MarketingTask;
  deniedTask: MarketingTask;
  executedSteps: StepRunResult[];
  boundarySummary: BoundarySummary;
  finalState: MarketingAgentState;
}

export interface HandoffContractDemoResult {
  task: MarketingTask;
  invalidTask: MarketingTask;
  executedSteps: StepRunResult[];
  handoffContractSummary: HandoffContractSummary;
  invalidReasons: string[];
  finalState: MarketingAgentState;
}

export interface OperatingCycleDemoResult {
  cycleOne: OperatingCycle;
  cycleTwo: OperatingCycle;
  executedSteps: StepRunResult[];
  cycleSummary: OperatingCycleSummary;
  queueSummary: QueueSummaryItem[];
  unfinishedTaskCount: number;
  finalState: MarketingAgentState;
}

export interface TemplateDemoResult {
  operatingCycleDemo: OperatingCycleDemoResult;
  templateContract: AgentTemplateContract;
  complianceReport: TemplateComplianceReport;
}

export interface SupervisorCommandIntakeResult {
  command: SupervisorCommand;
  decision: SupervisorCommandDecision;
  receipt: SupervisorCommandReceipt | null;
}

export interface SupervisorIntakeDemoResult {
  bootstrapResult: AgentBootstrapResult | null;
  bootstrapSummary: {
    agentId: string;
    department: DepartmentProfile["department"];
    profileId: string;
    loadedCapabilitiesCount: number;
    enabledFeatures: string[];
    bootstrapHistoryCount: number;
    latestBootstrapSummary: string;
  };
  departmentProfile: DepartmentProfile;
  supportedProfileSeeds: AgentDepartment[];
  setupSteps: StepRunResult[];
  supervisorResults: SupervisorCommandIntakeResult[];
  supervisorSummary: SupervisorCommandSummary;
  statusContract: AgentStatusContract;
  cycleSummary: OperatingCycleSummary;
  queueSummary: QueueSummaryItem[];
  latestTemplateCompliance: TemplateComplianceReport;
}

export interface InterAgentIntakeResult {
  contract: InterAgentIntakeContract;
  decision: InterAgentIntakeDecision;
  receipt: InterAgentIntakeReceipt;
}

export interface InterAgentIntakeDemoResult {
  supervisorDemo: SupervisorIntakeDemoResult;
  intakeResults: InterAgentIntakeResult[];
  intakeSummary: InterAgentIntakeSummary;
  statusContract: AgentStatusContract;
  cycleSummary: OperatingCycleSummary;
  queueSummary: QueueSummaryItem[];
  latestTemplateCompliance: TemplateComplianceReport;
}

export interface ToolAdapterDemoResult {
  interAgentDemo: InterAgentIntakeDemoResult;
  registeredAdapters: ToolAdapterContract[];
  adapterExecutions: ToolAdapterOutput[];
  toolAdapterSummary: ToolAdapterExecutionSummary;
  latestTemplateCompliance: TemplateComplianceReport;
}
