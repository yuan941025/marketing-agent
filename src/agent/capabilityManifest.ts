import {
  AgentCapabilityCategory,
  CapabilityManifest,
  CapabilityManifestItem,
  CapabilitySupportLevel,
  MarketingAgentState,
  ToolAdapterContract
} from "./types";

interface CapabilityManifestOptions {
  templateVersion?: string;
  profileId?: string;
  registeredAdapters?: ToolAdapterContract[];
}

function now(): string {
  return new Date().toISOString();
}

function createItem(input: {
  key: string;
  category: AgentCapabilityCategory;
  supportLevel: CapabilitySupportLevel;
  enabled: boolean;
  mockBacked: boolean;
  supervisorAccessible: boolean;
  summary: string;
}): CapabilityManifestItem {
  return input;
}

export function buildCapabilityManifestItems(
  state: MarketingAgentState,
  options: CapabilityManifestOptions = {}
): CapabilityManifestItem[] {
  const bootstrapHistory = state.bootstrapHistory ?? [];
  const registeredAdapters = options.registeredAdapters ?? [];
  const latestBootstrap =
    bootstrapHistory[bootstrapHistory.length - 1] ?? null;
  const enabledFeatures = latestBootstrap?.enabledFeatures ?? [];
  const adapterKeys =
    registeredAdapters.length > 0
      ? registeredAdapters.map((adapter) => adapter.key).join(", ")
      : "none";

  return [
    createItem({
      key: "persistent_state",
      category: "state",
      supportLevel: "enabled",
      enabled: true,
      mockBacked: false,
      supervisorAccessible: false,
      summary: "Persistent state is enabled and backed by local state.json storage."
    }),
    createItem({
      key: "task_lifecycle",
      category: "lifecycle",
      supportLevel: "mock",
      enabled: true,
      mockBacked: true,
      supervisorAccessible: false,
      summary: "Task lifecycle is mock-backed with deterministic planning, execution, and state persistence placeholders."
    }),
    createItem({
      key: "work_outputs",
      category: "output",
      supportLevel: "mock",
      enabled: true,
      mockBacked: true,
      supervisorAccessible: false,
      summary: "Work outputs are mock-backed (draft-only) with campaign briefs, message drafts, channel plans, and sales handoff notes."
    }),
    createItem({
      key: "approval_session",
      category: "approval",
      supportLevel: "enabled",
      enabled: true,
      mockBacked: false,
      supervisorAccessible: false,
      summary: "Approval sessions are enabled with review, revision, resubmit, and approval history flow."
    }),
    createItem({
      key: "task_queue",
      category: "queue",
      supportLevel: "mock",
      enabled: true,
      mockBacked: true,
      supervisorAccessible: false,
      summary: "Task queue is mock-backed with deterministic priority ordering and auto-continue task selection."
    }),
    createItem({
      key: "action_boundary",
      category: "boundary",
      supportLevel: "mock",
      enabled: true,
      mockBacked: true,
      supervisorAccessible: false,
      summary: "Action boundary is mock-backed with local deterministic policy evaluation for allowed, approval-required, and denied execution paths."
    }),
    createItem({
      key: "handoff_contract",
      category: "handoff",
      supportLevel: "partial",
      enabled: true,
      mockBacked: false,
      supervisorAccessible: false,
      summary: "Handoff contract support is enabled with validation and queueing for downstream sales handoff."
    }),
    createItem({
      key: "operating_cycle_memory",
      category: "cycle",
      supportLevel: "enabled",
      enabled: true,
      mockBacked: false,
      supervisorAccessible: false,
      summary: "Operating cycle memory is enabled with cycle snapshots, pause, resume, and completion tracking."
    }),
    createItem({
      key: "template_contract",
      category: "template",
      supportLevel: "enabled",
      enabled: true,
      mockBacked: false,
      supervisorAccessible: false,
      summary: "Template contract is enabled so this agent can act as a reusable department-agent base template."
    }),
    createItem({
      key: "bootstrap_profile",
      category: "bootstrap",
      supportLevel: "enabled",
      enabled: true,
      mockBacked: false,
      supervisorAccessible: false,
      summary:
        enabledFeatures.length > 0
          ? `Bootstrap profile is enabled with features: ${enabledFeatures.join(", ")}.`
          : "Bootstrap profile support is enabled with department profile and bootstrap config loading."
    }),
    createItem({
      key: "agent_status_contract",
      category: "status",
      supportLevel: "enabled",
      enabled: true,
      mockBacked: false,
      supervisorAccessible: true,
      summary: "Agent status contract is enabled for external status inspection across queue, tasks, approvals, boundary, handoff, outputs, and cycles."
    }),
    createItem({
      key: "supervisor_intake",
      category: "supervisor",
      supportLevel: "partial",
      enabled: true,
      mockBacked: true,
      supervisorAccessible: true,
      summary: "Supervisor intake is enabled locally (no external supervisor service) with commands for pause, resume, status refresh, approval, and task prioritization."
    }),
    createItem({
      key: "inter_agent_intake",
      category: "intake",
      supportLevel: "partial",
      enabled: true,
      mockBacked: true,
      supervisorAccessible: false,
      summary: "Inter-agent intake is enabled locally (no external multi-agent network) with contract validation and conversion into internal marketing tasks."
    }),
    createItem({
      key: "tool_adapter_contract",
      category: "tooling",
      supportLevel: "mock",
      enabled: true,
      mockBacked: true,
      supervisorAccessible: false,
      summary: `Tool adapter contract is mock-backed with local adapters registered for ${adapterKeys}.`
    })
  ];
}

export function buildCapabilityManifestSummary(
  manifest: CapabilityManifest
): string {
  return `${manifest.department} agent exposes ${manifest.totalCapabilities} capabilities, with ${manifest.enabledCapabilities} enabled, ${manifest.mockCapabilities} mock-backed, and ${manifest.supervisorAccessibleCapabilities} supervisor-accessible.`;
}

export function buildCapabilityManifest(
  state: MarketingAgentState,
  options: CapabilityManifestOptions = {}
): CapabilityManifest {
  const items = buildCapabilityManifestItems(state, options);

  const manifest: CapabilityManifest = {
    agentId: state.agentId,
    department: state.department,
    templateVersion: options.templateVersion,
    profileId: options.profileId,
    totalCapabilities: items.length,
    enabledCapabilities: items.filter((item) => item.enabled).length,
    mockCapabilities: items.filter((item) => item.mockBacked).length,
    supervisorAccessibleCapabilities: items.filter(
      (item) => item.supervisorAccessible
    ).length,
    generatedAt: now(),
    items,
    summaryLine: ""
  };

  manifest.summaryLine = buildCapabilityManifestSummary(manifest);

  return manifest;
}

