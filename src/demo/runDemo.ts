import { mkdir, readFile, rm, writeFile } from "fs/promises";
import path from "path";
import { MarketingAgent } from "../agent/marketingAgent";
import {
  buildMarketingAgentDemoOutput,
  type MarketingAgentDemoOutput
} from "../agent/uiOutput";
import { getStateFilePath } from "../state/stateStore";

declare const __dirname: string;

const runtimeStateFilePath = path.resolve(__dirname, "..", "..", "dist", "runtime", "state.json");
const demoOutputRelativePath = "dist/output/marketing-agent-demo.json";
const demoOutputFilePath = path.resolve(
  __dirname,
  "..",
  "..",
  demoOutputRelativePath
);

function renderSnapshotSummary(label: string, snapshot?: {
  activeTaskId: string | null;
  queueSummary: {
    total: number;
    queued: number;
    active: number;
    blocked: number;
    completed: number;
  };
  pendingApprovalSessionIds: string[];
  openExecutionGateIds: string[];
  queuedHandoffContractIds: string[];
}): void {
  if (!snapshot) {
    console.log(`${label}: none`);
    return;
  }

  console.log(
    `${label}: activeTask=${snapshot.activeTaskId ?? "none"}, queue(total=${snapshot.queueSummary.total}, queued=${snapshot.queueSummary.queued}, active=${snapshot.queueSummary.active}, blocked=${snapshot.queueSummary.blocked}, completed=${snapshot.queueSummary.completed}), pendingApprovals=${snapshot.pendingApprovalSessionIds.length}, openGates=${snapshot.openExecutionGateIds.length}, queuedContracts=${snapshot.queuedHandoffContractIds.length}`
  );
}

function assertRequiredFields(
  summaryName: string,
  fields: object
): void {
  const collectMissingFieldPaths = (
    value: unknown,
    path: string
  ): string[] => {
    if (value == null) {
      return [path];
    }

    if (typeof value === "string") {
      return value.trim().length === 0 ? [path] : [];
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return [path];
      }

      return value.flatMap((item, index) =>
        collectMissingFieldPaths(item, `${path}[${index}]`)
      );
    }

    if (typeof value === "object") {
      const entries = Object.entries(value as Record<string, unknown>);
      if (entries.length === 0) {
        return [path || "<root>"];
      }
      return entries.flatMap(([key, nestedValue]) =>
        collectMissingFieldPaths(nestedValue, path ? `${path}.${key}` : key)
      );
    }

    return [];
  };

  const missing = collectMissingFieldPaths(fields, "");
  if (missing.length > 0) throw new Error(`${summaryName} missing required field(s): ${missing.join(", ")}`);
}

function logSummaryContract(
  summaryName: string,
  fields: Record<string, unknown>
): void {
  assertRequiredFields(summaryName, fields);
  console.log(`${summaryName}:`);
  Object.entries(fields).forEach(([key, value]) => {
    const formattedValue = Array.isArray(value)
      ? value.join(", ")
      : value && typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
    console.log(`- ${key}=${formattedValue}`);
  });
}

async function writeDemoOutput(output: MarketingAgentDemoOutput): Promise<void> {
  await mkdir(path.dirname(demoOutputFilePath), { recursive: true });
  await writeFile(
    demoOutputFilePath,
    `${JSON.stringify(output, null, 2)}\n`,
    "utf8"
  );
}

function renderProductSummary(output: MarketingAgentDemoOutput): void {
  console.log("Origin AI Marketing Agent 展示摘要");
  console.log(`行銷部狀態：${output.status}`);
  console.log(`產出檔案路徑：${demoOutputRelativePath}`);
  console.log("campaign summary：");
  console.log(`- ${output.campaignSummary.title}`);
  console.log(`- ${output.campaignSummary.summary}`);
  console.log(`- 目標受眾：${output.campaignSummary.targetAudience}`);
  console.log(`- 主訊息：${output.campaignSummary.mainMessage}`);
  console.log("next actions：");
  output.nextActions.forEach((action) => {
    console.log(`- ${action.label}（${action.owner} / ${action.status}）`);
  });
  console.log("handoff summary：");
  console.log(`- 交接對象：${output.handoff.targetTeam}`);
  console.log(`- ${output.handoff.summary}`);
  console.log(`- 建議動作：${output.handoff.recommendedAction}`);
}

async function runDemoFlow(): Promise<void> {
  const agent = new MarketingAgent();
  await agent.reset();
  await agent.bootstrapAgent({
    bootstrapNote: "Origin AI AgentSpace Marketing Agent 展示輸出"
  });
  const marketingContentDemo = await agent.runMarketingContentStrengtheningDemo();
  const autoPublishDemo = await agent.runMarketingAutoPublishDemo();
  const demoOutput = buildMarketingAgentDemoOutput({
    contentDemo: marketingContentDemo,
    autoPublishDemo
  });

  await writeDemoOutput(demoOutput);
  renderProductSummary(demoOutput);
}

async function runVerboseDemoFlow(): Promise<void> {
  const agent = new MarketingAgent();
  const result = await agent.runReleaseContractDemo();
  const cloneReadinessDemo = result.cloneReadinessDemo;
  const runtimePolicyDemo = cloneReadinessDemo.runtimePolicyDemo;
  const capabilityManifestDemo = runtimePolicyDemo.capabilityManifestDemo;
  const toolAdapterDemo = capabilityManifestDemo.toolAdapterDemo;
  const interAgentDemo = toolAdapterDemo.interAgentDemo;
  const supervisorDemo = interAgentDemo.supervisorDemo;
  const complianceReport = result.latestTemplateCompliance;
  const passedItems = complianceReport.items.filter((item) => item.passed);
  const failedItems = complianceReport.items.filter((item) => !item.passed);
  const acceptedSupervisorExample = supervisorDemo.supervisorResults.find(
    (item) => item.decision.decision === "accepted"
  );
  const rejectedSupervisorExample = supervisorDemo.supervisorResults.find(
    (item) => item.decision.decision === "rejected"
  );
  const acceptedIntakeExample = interAgentDemo.intakeResults.find(
    (item) => item.decision.decision === "accepted"
  );
  const rejectedIntakeExample = interAgentDemo.intakeResults.find(
    (item) => item.decision.decision === "rejected"
  );
  const acceptedIntakeQueueItem = acceptedIntakeExample?.receipt.createdTaskId
    ? interAgentDemo.queueSummary.find(
        (item) => item.taskId === acceptedIntakeExample.receipt.createdTaskId
      )
    : undefined;

  console.log("Marketing Agent v2.8.0 Packaging & Release Contract Demo");
  console.log(`State file: ${runtimeStateFilePath}`);
  console.log("Bootstrap summary:");
  console.log(
    `- agentId=${supervisorDemo.bootstrapSummary.agentId} | department=${supervisorDemo.bootstrapSummary.department} | profileId=${supervisorDemo.bootstrapSummary.profileId}`
  );
  console.log(
    `- loadedCapabilities=${supervisorDemo.bootstrapSummary.loadedCapabilitiesCount} | enabledFeatures=${supervisorDemo.bootstrapSummary.enabledFeatures.join(", ") || "none"} | bootstrapHistory=${supervisorDemo.bootstrapSummary.bootstrapHistoryCount}`
  );
  console.log(`- ${supervisorDemo.bootstrapSummary.latestBootstrapSummary}`);
  console.log("Profile summary:");
  console.log(
    `- displayName=${supervisorDemo.departmentProfile.displayName} | defaultHandoffTarget=${supervisorDemo.departmentProfile.defaultHandoffTarget}`
  );
  console.log(
    `- requiredOutputs=${supervisorDemo.departmentProfile.requiredOutputTypes.join(", ")}`
  );
  console.log(
    `- capabilityPreset=${supervisorDemo.departmentProfile.capabilityPreset.join(", ")}`
  );
  console.log(
    `- outputPreset briefTitlePrefix=${supervisorDemo.departmentProfile.outputPreset.briefTitlePrefix} | defaultChannels=${supervisorDemo.departmentProfile.outputPreset.defaultChannels.join(", ")} | defaultCallToAction=${supervisorDemo.departmentProfile.outputPreset.defaultCallToAction}`
  );
  console.log(
    `- approvalPolicy approvalActionTypes=${supervisorDemo.departmentProfile.approvalPolicyPreset.approvalActionTypes.join(", ")} | deniedActionTypes=${supervisorDemo.departmentProfile.approvalPolicyPreset.deniedActionTypes.join(", ")}`
  );
  console.log(
    `- supportedProfileSeeds=${supervisorDemo.supportedProfileSeeds.join(", ")}`
  );

  console.log(
    `Setup steps: ${supervisorDemo.setupSteps
      .map((step) => step.executedStep ?? step.plannedStep)
      .join(" -> ")}`
  );

  console.log("Agent Status Contract Summary:");
  assertRequiredFields("Agent Status Contract Summary", {
    agentId: interAgentDemo.statusContract.agentId,
    department: interAgentDemo.statusContract.department, displayName: interAgentDemo.statusContract.displayName,
    bootstrapEnabledFeatures: interAgentDemo.statusContract.bootstrapEnabledFeatures,
    readinessStatus: interAgentDemo.statusContract.readinessStatus, healthStatus: interAgentDemo.statusContract.healthStatus,
    queue: interAgentDemo.statusContract.queue, tasks: interAgentDemo.statusContract.tasks, approvals: interAgentDemo.statusContract.approvals,
    boundary: interAgentDemo.statusContract.boundary, handoff: interAgentDemo.statusContract.handoff,
    outputs: interAgentDemo.statusContract.outputs, cycles: interAgentDemo.statusContract.cycles,
    updatedAt: interAgentDemo.statusContract.updatedAt,
    statusSummaryLine: interAgentDemo.statusContract.statusSummaryLine
  });
  console.log(
    `- agentId=${interAgentDemo.statusContract.agentId} | department=${interAgentDemo.statusContract.department} | displayName=${interAgentDemo.statusContract.displayName} | profileId=${interAgentDemo.statusContract.profileId ?? "none"}`
  );
  console.log(
    `- readiness=${interAgentDemo.statusContract.readinessStatus} | health=${interAgentDemo.statusContract.healthStatus} | activeTaskId=${interAgentDemo.statusContract.activeTaskId ?? "none"} | activeTaskTitle=${interAgentDemo.statusContract.activeTaskTitle ?? "none"}`
  );
  console.log(
    `- templateId=${interAgentDemo.statusContract.templateId ?? "none"} | templateVersion=${interAgentDemo.statusContract.templateVersion ?? "none"} | bootstrapEnabledFeatures=${interAgentDemo.statusContract.bootstrapEnabledFeatures.join(", ") || "none"} | updatedAt=${interAgentDemo.statusContract.updatedAt}`
  );
  console.log(
    `- nextSuggestedStep=${interAgentDemo.statusContract.nextSuggestedStep ?? "none"} | blockingReason=${interAgentDemo.statusContract.blockingReason ?? "none"}`
  );
  console.log(
    `- queue total=${interAgentDemo.statusContract.queue.total}, queued=${interAgentDemo.statusContract.queue.queued}, active=${interAgentDemo.statusContract.queue.active}, blocked=${interAgentDemo.statusContract.queue.blocked}, completed=${interAgentDemo.statusContract.queue.completed}`
  );
  console.log(
    `- tasks total=${interAgentDemo.statusContract.tasks.total}, queued=${interAgentDemo.statusContract.tasks.queued}, inProgress=${interAgentDemo.statusContract.tasks.inProgress}, waitingApproval=${interAgentDemo.statusContract.tasks.waitingApproval}, approved=${interAgentDemo.statusContract.tasks.approved}, completed=${interAgentDemo.statusContract.tasks.completed}, handedOff=${interAgentDemo.statusContract.tasks.handedOff}`
  );
  console.log(
    `- approvals total=${interAgentDemo.statusContract.approvals.totalSessions}, pending=${interAgentDemo.statusContract.approvals.pending}, revisionRequested=${interAgentDemo.statusContract.approvals.revisionRequested}, approved=${interAgentDemo.statusContract.approvals.approved}, rejected=${interAgentDemo.statusContract.approvals.rejected}, resubmitted=${interAgentDemo.statusContract.approvals.resubmitted}`
  );
  console.log(
    `- boundary intendedActions=${interAgentDemo.statusContract.boundary.totalIntendedActions}, evaluations=${interAgentDemo.statusContract.boundary.totalEvaluations}, allowed=${interAgentDemo.statusContract.boundary.allowed}, approvalRequired=${interAgentDemo.statusContract.boundary.approvalRequired}, denied=${interAgentDemo.statusContract.boundary.denied}, openGates=${interAgentDemo.statusContract.boundary.openGates}`
  );
  console.log(
    `- handoff contracts=${interAgentDemo.statusContract.handoff.totalContracts}, validated=${interAgentDemo.statusContract.handoff.validated}, invalid=${interAgentDemo.statusContract.handoff.invalid}, queued=${interAgentDemo.statusContract.handoff.queued}, queueItems=${interAgentDemo.statusContract.handoff.totalQueueItems}`
  );
  console.log(
    `- outputs briefs=${interAgentDemo.statusContract.outputs.briefs}, messageDrafts=${interAgentDemo.statusContract.outputs.messageDrafts}, channelPlans=${interAgentDemo.statusContract.outputs.channelPlans}, salesHandoffNotes=${interAgentDemo.statusContract.outputs.salesHandoffNotes}`
  );
  console.log(
    `- cycles total=${interAgentDemo.statusContract.cycles.totalCycles}, running=${interAgentDemo.statusContract.cycles.running}, paused=${interAgentDemo.statusContract.cycles.paused}, completed=${interAgentDemo.statusContract.cycles.completed}, currentCycleId=${interAgentDemo.statusContract.cycles.currentCycleId ?? "none"}, latestCycleNumber=${interAgentDemo.statusContract.cycles.latestCycleNumber}`
  );
  console.log(`- ${interAgentDemo.statusContract.statusSummaryLine}`);
  assertRequiredFields("Operational Summary Contracts", {
    supervisorSummary: supervisorDemo.supervisorSummary,
    intakeSummary: interAgentDemo.intakeSummary,
    queueSummary: interAgentDemo.queueSummary,
    cycleSummary: {
      totalCycles: interAgentDemo.cycleSummary.totalCycles,
      runningCycles: interAgentDemo.cycleSummary.runningCycles,
      pausedCycles: interAgentDemo.cycleSummary.pausedCycles,
      completedCycles: interAgentDemo.cycleSummary.completedCycles,
      latestCycleNumber: interAgentDemo.cycleSummary.latestCycleNumber,
      unfinishedTaskCount: interAgentDemo.cycleSummary.unfinishedTaskCount
    },
    registeredAdapters: toolAdapterDemo.registeredAdapters,
    toolAdapterSummary: toolAdapterDemo.toolAdapterSummary,
    capabilityManifestSummary: capabilityManifestDemo.capabilityManifestSummary,
    capabilityManifestSummaryLine: capabilityManifestDemo.capabilityManifest.summaryLine,
    runtimePolicySummary: runtimePolicyDemo.runtimePolicySummary,
    runtimePolicyContract: {
      approvalRequiredActionTypes: runtimePolicyDemo.runtimePolicy.approvalRequiredActionTypes,
      deniedActionTypes: runtimePolicyDemo.runtimePolicy.deniedActionTypes,
      allowedSupervisorCommands: runtimePolicyDemo.runtimePolicy.allowedSupervisorCommands,
      allowedIntakeSourceDepartments: runtimePolicyDemo.runtimePolicy.allowedIntakeSourceDepartments,
      defaultHandoffTarget: runtimePolicyDemo.runtimePolicy.defaultHandoffTarget,
      allowedToolAdapters: runtimePolicyDemo.runtimePolicy.allowedToolAdapters
    },
    cloneReadinessSummary: cloneReadinessDemo.cloneReadinessSummary,
    cloneReadinessSummaryLine: cloneReadinessDemo.cloneReadinessSummary.summaryLine
  });

  console.log("Supervisor Command Summary:");
  console.log(
    `- total=${supervisorDemo.supervisorSummary.totalCommands} | accepted=${supervisorDemo.supervisorSummary.acceptedCommands} | rejected=${supervisorDemo.supervisorSummary.rejectedCommands} | executed=${supervisorDemo.supervisorSummary.executedCommands} | failed=${supervisorDemo.supervisorSummary.failedCommands}`
  );

  if (acceptedSupervisorExample) {
    console.log("Accepted command example:");
    console.log(
      `- ${acceptedSupervisorExample.command.commandType} | decision=${acceptedSupervisorExample.decision.decision} | reason=${acceptedSupervisorExample.decision.reason} | receipt=${acceptedSupervisorExample.receipt?.summary ?? "none"}`
    );
  }

  if (rejectedSupervisorExample) {
    console.log("Rejected command example:");
    console.log(
      `- ${rejectedSupervisorExample.command.commandType} | decision=${rejectedSupervisorExample.decision.decision} | reason=${rejectedSupervisorExample.decision.reason}`
    );
  }

  console.log("Inter-Agent Intake Summary:");
  console.log(
    `- total=${interAgentDemo.intakeSummary.totalIntakes} | accepted=${interAgentDemo.intakeSummary.acceptedIntakes} | rejected=${interAgentDemo.intakeSummary.rejectedIntakes} | converted=${interAgentDemo.intakeSummary.convertedIntakes}`
  );

  if (acceptedIntakeExample) {
    console.log("Accepted intake example:");
    console.log(
      `- from=${acceptedIntakeExample.contract.sourceDepartment} | to=${acceptedIntakeExample.contract.targetDepartment} | taskTitle=${acceptedIntakeExample.contract.taskTitle} | decision=${acceptedIntakeExample.decision.decision} | receipt=${acceptedIntakeExample.receipt.summary}`
    );
  }

  if (acceptedIntakeQueueItem) {
    console.log(
      `- converted task=${acceptedIntakeQueueItem.title} | priority=${acceptedIntakeQueueItem.priority} | queueStatus=${acceptedIntakeQueueItem.queueStatus}`
    );
  }

  if (rejectedIntakeExample) {
    console.log("Rejected intake example:");
    console.log(
      `- from=${rejectedIntakeExample.contract.sourceDepartment} | to=${rejectedIntakeExample.contract.targetDepartment} | decision=${rejectedIntakeExample.decision.decision} | reason=${rejectedIntakeExample.decision.reason}`
    );
  }

  console.log("Queue summary after inter-agent intake:");
  interAgentDemo.queueSummary.forEach((item) => {
    console.log(
      `- ${item.title} | priority=${item.priority} | taskStatus=${item.taskStatus} | queueStatus=${item.queueStatus} | next=${item.nextSuggestedStep}`
    );
  });
  console.log(
    `Cycle summary after inter-agent intake: currentCycleId=${interAgentDemo.cycleSummary.currentCycleId ?? "none"}, totalCycles=${interAgentDemo.cycleSummary.totalCycles}, running=${interAgentDemo.cycleSummary.runningCycles}, paused=${interAgentDemo.cycleSummary.pausedCycles}, completed=${interAgentDemo.cycleSummary.completedCycles}, latestCycleNumber=${interAgentDemo.cycleSummary.latestCycleNumber}, unfinishedTasks=${interAgentDemo.cycleSummary.unfinishedTaskCount}`
  );

  console.log("Registered Tool Adapters:");
  toolAdapterDemo.registeredAdapters.forEach((adapter) => {
    console.log(
      `- ${adapter.key} | displayName=${adapter.displayName} | actions=${adapter.supportedActions.join(", ")}`
    );
  });

  console.log("Tool Adapter Execution Examples:");
  toolAdapterDemo.adapterExecutions.slice(0, 2).forEach((execution, index) => {
    console.log(
      `- example${index + 1}: adapter=${execution.adapterKey} | status=${execution.status} | summary=${execution.summary}`
    );
  });

  console.log("Tool Adapter Execution Summary:");
  console.log(
    `- total=${toolAdapterDemo.toolAdapterSummary.totalExecutions} | success=${toolAdapterDemo.toolAdapterSummary.successExecutions} | failed=${toolAdapterDemo.toolAdapterSummary.failedExecutions} | adaptersRegistered=${toolAdapterDemo.toolAdapterSummary.adaptersRegistered}`
  );

  console.log("Capability Manifest Summary:");
  console.log(
    `- total=${capabilityManifestDemo.capabilityManifestSummary.totalCapabilities} | enabled=${capabilityManifestDemo.capabilityManifestSummary.enabledCapabilities} | mockBacked=${capabilityManifestDemo.capabilityManifestSummary.mockCapabilities} | supervisorAccessible=${capabilityManifestDemo.capabilityManifestSummary.supervisorAccessibleCapabilities}`
  );
  [
    "persistent_state",
    "task_queue",
    "handoff_contract",
    "supervisor_intake",
    "tool_adapter_contract"
  ]
    .map((key) =>
      capabilityManifestDemo.capabilityManifest.items.find((item) => item.key === key)
    )
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .forEach((item) => {
      console.log(
        `- ${item.key} | category=${item.category} | supportLevel=${item.supportLevel} | enabled=${String(item.enabled)} | mockBacked=${String(item.mockBacked)} | supervisorAccessible=${String(item.supervisorAccessible)}`
      );
    });
  console.log(`- ${capabilityManifestDemo.capabilityManifest.summaryLine}`);

  console.log("Runtime Policy Summary:");
  console.log(
    `- policyName=${runtimePolicyDemo.runtimePolicySummary.policyName} | version=${runtimePolicyDemo.runtimePolicySummary.version} | department=${runtimePolicyDemo.runtimePolicySummary.department} | supportLevel=${runtimePolicyDemo.runtimePolicySummary.supportLevel}`
  );
  console.log(
    `- approvalRequired=${runtimePolicyDemo.runtimePolicy.approvalRequiredActionTypes.join(", ")}`
  );
  console.log(
    `- deniedActions=${runtimePolicyDemo.runtimePolicy.deniedActionTypes.join(", ")}`
  );
  console.log(
    `- allowedSupervisorCommands=${runtimePolicyDemo.runtimePolicy.allowedSupervisorCommands.join(", ")}`
  );
  console.log(
    `- allowedIntakeSources=${runtimePolicyDemo.runtimePolicy.allowedIntakeSourceDepartments.join(", ")}`
  );
  console.log(`- defaultHandoffTarget=${runtimePolicyDemo.runtimePolicy.defaultHandoffTarget}`);
  console.log(
    `- allowedToolAdapters=${runtimePolicyDemo.runtimePolicy.allowedToolAdapters.join(", ")}`
  );
  console.log(`- ${runtimePolicyDemo.runtimePolicySummary.summaryLine}`);
  console.log(
    `- policy effect examples: unknown_command rejected=${Boolean(rejectedSupervisorExample)}, intake target mismatch rejected=${Boolean(rejectedIntakeExample)}, approvalRequiredEvaluations=${interAgentDemo.statusContract.boundary.approvalRequired}`
  );

  console.log("Clone Readiness Summary:");
  console.log(
    `- readinessStatus=${cloneReadinessDemo.cloneReadinessSummary.readinessStatus} | reusableFoundation=${cloneReadinessDemo.cloneReadinessSummary.reusableFoundationCount} | marketingSpecific=${cloneReadinessDemo.cloneReadinessSummary.marketingSpecificCount} | requiredCloneSteps=${cloneReadinessDemo.cloneReadinessSummary.requiredCloneStepCount}`
  );
  console.log("Reusable foundation examples:");
  cloneReadinessDemo.cloneReadinessContract.items
    .filter((item) => item.category === "reusable_foundation")
    .slice(0, 3)
    .forEach((item) => {
      console.log(`- ${item.key} | actionRequired=${String(item.actionRequired)} | ${item.summary}`);
    });
  console.log("Marketing-specific examples:");
  cloneReadinessDemo.cloneReadinessContract.items
    .filter((item) => item.category === "marketing_specific")
    .slice(0, 3)
    .forEach((item) => {
      console.log(`- ${item.key} | actionRequired=${String(item.actionRequired)} | ${item.summary}`);
    });
  console.log("Required clone step examples:");
  cloneReadinessDemo.cloneReadinessContract.items
    .filter((item) => item.category === "required_clone_step")
    .slice(0, 3)
    .forEach((item) => {
      console.log(`- ${item.key} | actionRequired=${String(item.actionRequired)} | ${item.summary}`);
    });
  console.log(`- ${cloneReadinessDemo.cloneReadinessSummary.summaryLine}`);

  console.log("Release Contract Summary:");
  console.log(
    `- releaseVersion=${result.releaseSummary.releaseVersion} | readinessStatus=${result.releaseSummary.readinessStatus} | includedCapabilities=${result.releaseSummary.includedCapabilityCount} | mockFeatures=${result.releaseSummary.mockFeatureCount} | knownLimits=${result.releaseSummary.knownLimitCount}`
  );
  console.log(`- ${result.releaseContract.releaseScopeSummary}`);
  console.log("Included capability examples:");
  result.releaseContract.items
    .filter((item) => item.category === "included_capability")
    .slice(0, 3)
    .forEach((item) => {
      console.log(`- ${item.key} | ${item.summary}`);
    });
  console.log("Mock feature examples:");
  result.releaseContract.items
    .filter((item) => item.category === "mock_feature")
    .slice(0, 3)
    .forEach((item) => {
      console.log(`- ${item.key} | ${item.summary}`);
    });
  console.log("Known limit examples:");
  result.releaseContract.items
    .filter((item) => item.category === "known_limit")
    .slice(0, 3)
    .forEach((item) => {
      console.log(`- ${item.key} | ${item.summary}`);
    });
  console.log(`- ${result.releaseSummary.summaryLine}`);

  console.log("Template compliance:");
  console.log(
    `- template=${agent.getTemplateContract().templateName} | version=${agent.getTemplateContract().version} | department=${agent.getTemplateContract().department}`
  );
  console.log(
    `- overallPassed=${String(complianceReport.overallPassed)} | capabilities=${agent.getTemplateContract().requiredCapabilities.length} | requiredMethods=${agent.getTemplateContract().requiredMethods.length} | passedItems=${passedItems.length} | failedItems=${failedItems.length}`
  );

  [
    passedItems.find((item) => item.detail === "state.taskQueue exists"),
    passedItems.find((item) => item.detail === "capability task_queue declared"),
    passedItems.find((item) => item.detail === "method runNextAvailableStep available"),
    passedItems.find((item) => item.detail === "support getCycleSummary available")
  ]
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .forEach((item) => {
      console.log(`- ${item.detail}`);
    });

  const marketingContentDemo = await agent.runMarketingContentStrengtheningDemo();

  console.log("Marketing Department Strengthening:");
  assertRequiredFields("Content Plan", marketingContentDemo.contentPlan);
  assertRequiredFields("Content CTA", marketingContentDemo.contentCTA);
  assertRequiredFields("Content Draft", marketingContentDemo.contentDraft);
  assertRequiredFields("Posting Queue", marketingContentDemo.queueItem);
  assertRequiredFields("Content Calendar Summary", marketingContentDemo.contentCalendarSummary);
  assertRequiredFields("Publish Candidate", marketingContentDemo.publishCandidate);
  assertRequiredFields("Marketing Readiness", marketingContentDemo.marketingReadinessSummary);
  assertRequiredFields("Marketing Content Summaries", {
    contentPlanSummary: marketingContentDemo.contentPlanSummary,
    ctaSummary: marketingContentDemo.ctaSummary,
    contentDraftSummary: marketingContentDemo.contentDraftSummary,
    postingSummary: marketingContentDemo.postingSummary,
    weeklyPostingSummary: marketingContentDemo.weeklyPostingSummary,
    publishCandidateSummary: marketingContentDemo.publishCandidateSummary,
    marketingReadinessSummaryLine:
      marketingContentDemo.marketingReadinessSummary.summaryLine
  });
  const marketingContentSummaryContract = {
    contentPlan: marketingContentDemo.contentPlan,
    contentCTA: marketingContentDemo.contentCTA,
    contentDraft: marketingContentDemo.contentDraft,
    postingQueueItem: marketingContentDemo.queueItem,
    contentCalendarSummary: marketingContentDemo.contentCalendarSummary,
    publishCandidate: marketingContentDemo.publishCandidate,
    marketingReadiness: marketingContentDemo.marketingReadinessSummary,
    contentPlanSummary: marketingContentDemo.contentPlanSummary,
    ctaSummary: marketingContentDemo.ctaSummary,
    contentDraftSummary: marketingContentDemo.contentDraftSummary,
    postingSummary: marketingContentDemo.postingSummary,
    weeklyPostingSummary: marketingContentDemo.weeklyPostingSummary,
    publishCandidateSummary: marketingContentDemo.publishCandidateSummary,
    marketingReadinessSummaryLine:
      marketingContentDemo.marketingReadinessSummary.summaryLine
  };
  logSummaryContract(
    "Marketing Content Summary Contract",
    marketingContentSummaryContract
  );
  console.log("Phase 1 | Content Planning");
  console.log(
    `- contentPlanId=${marketingContentDemo.contentPlan.contentPlanId} | campaignTheme=${marketingContentDemo.contentPlan.campaignTheme} | contentGoal=${marketingContentDemo.contentPlan.contentGoal}`
  );
  console.log(
    `- audienceIntent=${marketingContentDemo.contentPlan.audienceIntent} | plannedAtLabel=${marketingContentDemo.contentPlan.plannedAtLabel}`
  );
  console.log(
    `- primaryMessage=${marketingContentDemo.contentPlan.primaryMessage} | platformTargets=${marketingContentDemo.contentPlan.platformTargets.join(", ")} | suggestedAngles=${marketingContentDemo.contentPlan.suggestedContentAngles.join(", ")}`
  );
  console.log(`- contentPlanSummary=${marketingContentDemo.contentPlanSummary}`);

  console.log("Phase 2 | CTA + Drafting");
  console.log(
    `- ctaId=${marketingContentDemo.contentCTA.ctaId} | ctaType=${marketingContentDemo.contentCTA.ctaType} | ctaIntent=${marketingContentDemo.contentCTA.ctaIntent}`
  );
  console.log(
    `- ctaText=${marketingContentDemo.contentCTA.ctaText} | destinationHint=${marketingContentDemo.contentCTA.destinationHint} | createdAtLabel=${marketingContentDemo.contentCTA.createdAtLabel}`
  );
  console.log(`- ctaSummary=${marketingContentDemo.ctaSummary}`);
  console.log(
    `- contentDraftId=${marketingContentDemo.contentDraft.contentDraftId} | contentPlanId=${marketingContentDemo.contentDraft.contentPlanId} | ctaId=${marketingContentDemo.contentDraft.ctaId} | headline=${marketingContentDemo.contentDraft.headline}`
  );
  console.log(
    `- hookLine=${marketingContentDemo.contentDraft.hookLine} | bodySummary=${marketingContentDemo.contentDraft.bodySummary} | platformTarget=${marketingContentDemo.contentDraft.platformTarget} | draftStatus=${marketingContentDemo.contentDraft.draftStatus} | callToAction=${marketingContentDemo.contentDraft.callToAction} | visualDirection=${marketingContentDemo.contentDraft.visualDirection} | createdAtLabel=${marketingContentDemo.contentDraft.createdAtLabel}`
  );
  console.log(`- contentDraftSummary=${marketingContentDemo.contentDraftSummary}`);

  console.log("Phase 3 | Posting Queue");
  console.log(
    `- queueItemId=${marketingContentDemo.queueItem.queueItemId} | queueStatus=${marketingContentDemo.queueItem.queueStatus} | scheduledLabel=${marketingContentDemo.queueItem.scheduledLabel}`
  );
  console.log(
    `- platformTarget=${marketingContentDemo.queueItem.platformTarget} | queuePriority=${marketingContentDemo.queueItem.queuePriority} | contentDraftId=${marketingContentDemo.queueItem.contentDraftId} | queuedAtLabel=${marketingContentDemo.queueItem.queuedAtLabel}`
  );
  console.log(`- postingSummary=${marketingContentDemo.postingSummary}`);

  console.log("Phase 4 | Content Calendar");
  console.log(
    `- totalPlannedItems=${marketingContentDemo.contentCalendarSummary.totalPlannedItems} | totalQueuedItems=${marketingContentDemo.contentCalendarSummary.totalQueuedItems} | totalReadyForReview=${marketingContentDemo.contentCalendarSummary.totalReadyForReview} | totalScheduledItems=${marketingContentDemo.contentCalendarSummary.totalScheduledItems}`
  );
  console.log(
    `- primaryPlatforms=${marketingContentDemo.contentCalendarSummary.primaryPlatforms.join(", ")} | topCampaignTheme=${marketingContentDemo.contentCalendarSummary.topCampaignTheme}`
  );
  console.log(`- weeklyPostingSummary=${marketingContentDemo.weeklyPostingSummary}`);

  console.log("Phase 5 | Publish Candidate");
  console.log(
    `- publishCandidateId=${marketingContentDemo.publishCandidate.publishCandidateId} | publishReadiness=${marketingContentDemo.publishCandidate.publishReadiness} | approvalHint=${marketingContentDemo.publishCandidate.approvalHint}`
  );
  console.log(
    `- contentDraftId=${marketingContentDemo.publishCandidate.contentDraftId} | platformTarget=${marketingContentDemo.publishCandidate.platformTarget} | createdAtLabel=${marketingContentDemo.publishCandidate.createdAtLabel} | publishReasonSummary=${marketingContentDemo.publishCandidate.publishReasonSummary}`
  );
  console.log(
    `- publishCandidateSummary=${marketingContentDemo.publishCandidateSummary}`
  );

  console.log("Phase 6 | Marketing Readiness");
  console.log(
    `- contentPlanningReady=${marketingContentDemo.marketingReadinessSummary.contentPlanningReady} | ctaReady=${marketingContentDemo.marketingReadinessSummary.ctaReady} | draftingReady=${marketingContentDemo.marketingReadinessSummary.draftingReady}`
  );
  console.log(
    `- postingQueueReady=${marketingContentDemo.marketingReadinessSummary.postingQueueReady} | calendarReady=${marketingContentDemo.marketingReadinessSummary.calendarReady} | publishCandidateReady=${marketingContentDemo.marketingReadinessSummary.publishCandidateReady}`
  );
  console.log(
    `- inquiryGenerationReady=${marketingContentDemo.marketingReadinessSummary.inquiryGenerationReady} | generatedAtLabel=${marketingContentDemo.marketingReadinessSummary.generatedAtLabel}`
  );
  console.log(
    `- marketingReadinessSummary=${marketingContentDemo.marketingReadinessSummary.summaryLine}`
  );

  const autoPublishDemo = await agent.runMarketingAutoPublishDemo();

  console.log("Marketing Auto Posting:");
  const autoPublishSelectionContract =
    autoPublishDemo.autoPublish.selectionStatus === "selected"
      ? {
          autoPublishId: autoPublishDemo.autoPublish.autoPublishId,
          selectedQueueItemId: autoPublishDemo.autoPublish.selectedQueueItemId,
          contentDraftId: autoPublishDemo.autoPublish.contentDraftId,
          platformTarget: autoPublishDemo.autoPublish.platformTarget,
          selectionStatus: autoPublishDemo.autoPublish.selectionStatus,
          selectionReason: autoPublishDemo.autoPublish.selectionReason,
          selectedAtLabel: autoPublishDemo.autoPublish.selectedAtLabel
        }
      : {
          autoPublishId: autoPublishDemo.autoPublish.autoPublishId,
          selectionStatus: autoPublishDemo.autoPublish.selectionStatus,
          selectionReason: autoPublishDemo.autoPublish.selectionReason,
          selectedAtLabel: autoPublishDemo.autoPublish.selectedAtLabel
        };
  assertRequiredFields("Auto Publish Selection", autoPublishSelectionContract);
  assertRequiredFields("Publish Execution", autoPublishDemo.publishExecution);
  assertRequiredFields("Publish Receipt", autoPublishDemo.publishReceipt);
  const marketingAutoPublishSummaryContract = {
    autoPublish: autoPublishSelectionContract,
    publishExecution: autoPublishDemo.publishExecution,
    publishReceipt: autoPublishDemo.publishReceipt,
    autoPublishSummary: autoPublishDemo.autoPublishSummary
  };
  logSummaryContract(
    "Marketing Auto Publish Summary Contract",
    marketingAutoPublishSummaryContract
  );
  console.log("Phase 1 | Ready content selected");
  console.log(
    `- autoPublishId=${autoPublishDemo.autoPublish.autoPublishId} | selectionStatus=${autoPublishDemo.autoPublish.selectionStatus} | selectedQueueItemId=${autoPublishDemo.autoPublish.selectedQueueItemId ?? "none"}`
  );
  console.log(
    `- contentDraftId=${autoPublishDemo.autoPublish.contentDraftId ?? "none"} | platformTarget=${autoPublishDemo.autoPublish.platformTarget ?? "none"} | selectedAtLabel=${autoPublishDemo.autoPublish.selectedAtLabel}`
  );
  console.log(`- selectionReason=${autoPublishDemo.autoPublish.selectionReason}`);

  console.log("Phase 2 | Auto publish execution");
  console.log(
    `- publishExecutionId=${autoPublishDemo.publishExecution.publishExecutionId} | executionMode=${autoPublishDemo.publishExecution.executionMode} | executionStatus=${autoPublishDemo.publishExecution.executionStatus}`
  );
  console.log(
    `- contentDraftId=${autoPublishDemo.publishExecution.contentDraftId} | platformTarget=${autoPublishDemo.publishExecution.platformTarget} | executedAtLabel=${autoPublishDemo.publishExecution.executedAtLabel}`
  );
  console.log(
    `- publishExecutionSummary=${autoPublishDemo.publishExecution.executionSummary}`
  );

  console.log("Phase 3 | Publish receipt");
  console.log(
    `- publishReceiptId=${autoPublishDemo.publishReceipt.publishReceiptId} | receiptStatus=${autoPublishDemo.publishReceipt.receiptStatus}`
  );
  console.log(
    `- publishExecutionId=${autoPublishDemo.publishReceipt.publishExecutionId} | recordedAtLabel=${autoPublishDemo.publishReceipt.recordedAtLabel}`
  );
  console.log(
    `- publishReceiptSummary=${autoPublishDemo.publishReceipt.receiptSummary}`
  );
  console.log(`- autoPublishSummary=${autoPublishDemo.autoPublishSummary}`);

  if (failedItems.length > 0) {
    console.log("Failed compliance items:");
    failedItems.forEach((item) => {
      console.log(`- ${item.detail}`);
    });
  }
}

export async function runDemo(): Promise<void> {
  const stateFilePath = getStateFilePath();
  const noPersistRuntimeState = ["1", "true", "yes"].includes(
    (process.env.MARKETING_AGENT_DEMO_NO_PERSIST ?? "").toLowerCase()
  );
  const demoSnapshotFilePath = path.resolve(
    path.dirname(runtimeStateFilePath),
    "state.demo.snapshot.json"
  );
  let stateFileExisted = true;
  let originalState: string;
  try {
    originalState = await readFile(stateFilePath, "utf8");
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException)?.code !== "ENOENT") throw error;
    stateFileExisted = false;
    originalState = "{}";
    await mkdir(path.dirname(stateFilePath), { recursive: true });
    await writeFile(stateFilePath, originalState, "utf8");
  }

  try {
    await runDemoFlow();
    if (!noPersistRuntimeState) {
      const demoStateSnapshot = await readFile(stateFilePath, "utf8");
      await mkdir(path.dirname(demoSnapshotFilePath), { recursive: true });
      await writeFile(demoSnapshotFilePath, demoStateSnapshot, "utf8");
    }
  } finally {
    if (!stateFileExisted) {
      await rm(stateFilePath, { force: true });
    } else {
      await writeFile(stateFilePath, originalState, "utf8");
    }
  }
}



