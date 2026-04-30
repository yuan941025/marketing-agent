import {
  AgentCapabilityKey,
  AgentTemplateContract,
  AgentTemplateRequirement
} from "./types";

const templateVersion = "v2.8.0";

function now(): string {
  return new Date().toISOString();
}

function getRequiredCapabilities(): AgentCapabilityKey[] {
  return [
    "persistent_state",
    "task_lifecycle",
    "work_outputs",
    "approval_session",
    "task_queue",
    "action_boundary",
    "handoff_contract",
    "operating_cycle_memory"
  ];
}

export function getBaseDepartmentAgentRequirements(): AgentTemplateRequirement[] {
  return [
    {
      key: "persistent_state",
      description: "Agent must keep durable state across runs",
      required: true
    },
    {
      key: "task_lifecycle",
      description: "Agent must support queueable lifecycle progression",
      required: true
    },
    {
      key: "handoff_contract",
      description: "Agent must produce validated handoff contracts",
      required: true
    },
    {
      key: "operating_cycle_memory",
      description: "Agent must preserve and resume operating cycles",
      required: true
    }
  ];
}

export function getBaseDepartmentAgentTemplate(): AgentTemplateContract {
  const timestamp = now();

  return {
    id: "department-agent-template-base",
    templateName: "Department Agent Base Template",
    version: templateVersion,
    department: "generic",
    requiredStateFields: [
      "tasks",
      "taskQueue",
      "approvalSessions",
      "executionGates",
      "handoffContracts",
      "outputs",
      "operatingCycles",
      "cycleSnapshots",
      "bootstrapConfig",
      "bootstrapHistory",
      "activeDepartmentProfile",
      "activeRuntimePolicy",
      "lastRuntimePolicySummary",
      "supervisorCommands",
      "supervisorCommandDecisions",
      "supervisorCommandReceipts",
      "interAgentIntakeContracts",
      "interAgentIntakeDecisions",
      "interAgentIntakeReceipts",
      "toolAdapterExecutions",
      "lastCapabilityManifest",
      "lastCloneReadinessReport",
      "lastReleaseContract"
    ],
    requiredCapabilities: getRequiredCapabilities(),
    requiredMethods: [
      "createTask",
      "runNextAvailableStep",
      "approvePendingSession",
      "requestRevisionOnPendingSession",
      "resubmitRevisionSession",
      "getQueueSummary",
      "getBoundarySummary",
      "getHandoffContractSummary",
      "getCycleSummary",
      "bootstrapAgent",
      "getDepartmentProfile",
      "getBootstrapSummary",
      "getAgentStatusContract",
      "getReadinessStatus",
      "getHealthStatus",
      "getStatusSummaryLine",
      "intakeSupervisorCommand",
      "getSupervisorCommandSummary",
      "intakeAgentTask",
      "getInterAgentIntakeSummary",
      "getInterAgentIntakes",
      "getToolAdapters",
      "executeToolAdapter",
      "getToolAdapterExecutionSummary",
      "getCapabilityManifest",
      "getCapabilityManifestSummary",
      "getRuntimePolicy",
      "getRuntimePolicySummary",
      "getCloneReadinessContract",
      "getCloneReadinessSummary",
      "getReleaseContract",
      "getReleaseSummary"
    ],
    requiredHandoffSupport: [
      "state.handoffContracts",
      "state.handoffValidations",
      "method.getHandoffContractSummary"
    ],
    requiredBoundarySupport: [
      "state.boundaryEvaluations",
      "state.executionGates",
      "method.getBoundarySummary"
    ],
    requiredCycleSupport: [
      "state.operatingCycles",
      "state.cycleSnapshots",
      "method.startCycle",
      "method.resumeUnfinishedWork",
      "method.getCycleSummary"
    ],
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function getMarketingAgentTemplateContract(): AgentTemplateContract {
  const baseTemplate = getBaseDepartmentAgentTemplate();

  return {
    ...baseTemplate,
    id: "marketing-agent-template-contract",
    templateName: "Marketing Department Agent Template",
    department: "marketing",
    updatedAt: now()
  };
}
