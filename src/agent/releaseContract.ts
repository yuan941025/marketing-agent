import {
  MarketingAgentState,
  ReleaseContract,
  ReleaseContractItem,
  ReleaseReadinessStatus
} from "./types";

const releaseVersion = "v2.8.0";

function now(): string {
  return new Date().toISOString();
}

function resolveReleaseVersion(version?: string): string {
  return !version || version === "v2.7.0" ? releaseVersion : version;
}

function createItem(
  key: string,
  category: ReleaseContractItem["category"],
  summary: string
): ReleaseContractItem {
  return {
    key,
    category,
    summary
  };
}

export function buildReleaseContractItems(
  _state: MarketingAgentState
): ReleaseContractItem[] {
  return [
    createItem(
      "department_agent_foundation_release",
      "release_scope",
      "This release packages the marketing department agent as a sealed local runtime for intake, planning, approvals, reporting, and publish orchestration."
    ),
    createItem(
      "clone_ready_release",
      "release_scope",
      "This release includes clone readiness and reusable department-start reporting for future marketing runtime launches."
    ),
    createItem(
      "template_bootstrap_release",
      "release_scope",
      "This release includes template contract, bootstrap profile, and startup configuration support."
    ),
    createItem(
      "runtime_policy_release",
      "release_scope",
      "This release includes runtime policy, action boundary, and execution gating contract support."
    ),
    createItem(
      "status_and_manifest_release",
      "release_scope",
      "This release includes status, capability manifest, release summary, and health reporting contracts."
    ),
    createItem(
      "marketing_content_operations_release",
      "release_scope",
      "This release includes campaign brief, CTA, drafting, queue, calendar, and publish candidate surfaces."
    ),
    createItem(
      "marketing_readiness_release",
      "release_scope",
      "This release includes marketing readiness, operating cycle memory, and handoff summary surfaces."
    ),
    createItem(
      "auto_frontline_publish_release",
      "release_scope",
      "This release includes local auto-publish execution, approval flow, receipts, and trace history."
    ),
    createItem(
      "persistent_state",
      "included_capability",
      "Persistent state is included in the local marketing runtime release."
    ),
    createItem(
      "task_lifecycle",
      "included_capability",
      "Task lifecycle is included in the local marketing runtime release."
    ),
    createItem(
      "work_outputs",
      "included_capability",
      "Work outputs are included in the local marketing runtime release."
    ),
    createItem(
      "approval_session",
      "included_capability",
      "Approval session is included in the local marketing runtime release."
    ),
    createItem(
      "task_queue",
      "included_capability",
      "Task queue and auto-continue are included in the local marketing runtime release."
    ),
    createItem(
      "action_boundary",
      "included_capability",
      "Action boundary is included in the local marketing runtime release."
    ),
    createItem(
      "handoff_contract",
      "included_capability",
      "Handoff contract is included in the local marketing runtime release."
    ),
    createItem(
      "operating_cycle_memory",
      "included_capability",
      "Operating cycle memory is included in the local marketing runtime release."
    ),
    createItem(
      "template_contract",
      "included_capability",
      "Template contract is included in the local marketing runtime release."
    ),
    createItem(
      "bootstrap_profile",
      "included_capability",
      "Bootstrap profile is included in the local marketing runtime release."
    ),
    createItem(
      "agent_status_contract",
      "included_capability",
      "Agent status contract is included in the local marketing runtime release."
    ),
    createItem(
      "supervisor_intake",
      "included_capability",
      "Supervisor intake is included in the local marketing runtime release."
    ),
    createItem(
      "inter_agent_intake",
      "included_capability",
      "Inter-agent intake is included in the local marketing runtime release."
    ),
    createItem(
      "tool_adapter_contract",
      "included_capability",
      "Tool adapter contract is included in the local marketing runtime release."
    ),
    createItem(
      "capability_manifest",
      "included_capability",
      "Capability manifest is included in the local marketing runtime release."
    ),
    createItem(
      "runtime_policy",
      "included_capability",
      "Runtime policy is included in the local marketing runtime release."
    ),
    createItem(
      "clone_readiness",
      "included_capability",
      "Clone readiness is included in the local marketing runtime release."
    ),
    createItem(
      "mock_outputs",
      "mock_feature",
      "Marketing work outputs remain mock-backed in this release."
    ),
    createItem(
      "mock_tool_adapters",
      "mock_feature",
      "Tool adapters remain mock-backed in this release."
    ),
    createItem(
      "mock_supervisor_commands",
      "mock_feature",
      "Supervisor command handling remains mock-backed in this release."
    ),
    createItem(
      "mock_inter_agent_intake",
      "mock_feature",
      "Inter-agent intake remains mock-backed in this release."
    ),
    createItem(
      "mock_policy_driven_execution",
      "mock_feature",
      "Policy-driven execution is local and deterministic in this release."
    ),
    createItem(
      "no_real_external_platform_execution",
      "known_limit",
      "No real external platform execution is included in this release."
    ),
    createItem(
      "no_real_supervisor_service",
      "known_limit",
      "No real supervisor service is included in this release."
    ),
    createItem(
      "no_real_multi_agent_network",
      "known_limit",
      "No real multi-agent network is included in this release."
    ),
    createItem(
      "no_real_policy_engine",
      "known_limit",
      "No real policy engine is included in this release."
    ),
    createItem(
      "no_real_release_pipeline",
      "known_limit",
      "No real release pipeline is included in this release."
    )
  ];
}

export function buildReleaseSummary(contract: ReleaseContract): string {
  const hasMockFeatures = contract.mockFeatureCount > 0;

  if (contract.readinessStatus === "ready") {
    return `Marketing Agent ${contract.releaseVersion} is release-ready as a sealed local marketing runtime package with ${contract.includedCapabilityCount} included capabilities and ${contract.knownLimitCount} known limits.`;
  }

  if (contract.readinessStatus === "mostly_ready") {
    if (hasMockFeatures) {
      return `Marketing Agent ${contract.releaseVersion} is mostly ready as a sealed local marketing runtime package with ${contract.includedCapabilityCount} included capabilities, ${contract.mockFeatureCount} documented mock-backed release features, and ${contract.knownLimitCount} known limits.`;
    }

    return `Marketing Agent ${contract.releaseVersion} is mostly ready as a sealed local marketing runtime package but still has incomplete sealed runtime contracts.`;
  }

  return `Marketing Agent ${contract.releaseVersion} is not ready for release because required sealed runtime package contracts are missing.`;
}

export function buildReleaseContract(
  state: MarketingAgentState,
  options: {
    templateVersion?: string;
    releaseVersion?: string;
    statusContractAvailable?: boolean;
  } = {}
): ReleaseContract {
  const items = buildReleaseContractItems(state);
  const includedCapabilityCount = items.filter(
    (item) => item.category === "included_capability"
  ).length;
  const releaseItemMockFeatureCount = items.filter(
    (item) => item.category === "mock_feature"
  ).length;
  const manifestMockFeatureCount =
    state.lastCapabilityManifest?.mockCapabilities ?? 0;
  const unresolvedMockFeatureCount = Math.max(
    releaseItemMockFeatureCount,
    manifestMockFeatureCount
  );
  const knownLimitCount = items.filter(
    (item) => item.category === "known_limit"
  ).length;
  const releaseScopeCount = items.filter(
    (item) => item.category === "release_scope"
  ).length;

  const cloneReady = state.lastCloneReadinessReport?.readinessStatus === "ready";
  const capabilityManifestReady =
    (state.lastCapabilityManifest?.items.length ?? 0) >= 14;
  const runtimePolicyReady = Boolean(state.activeRuntimePolicy);
  const statusContractReady = options.statusContractAvailable ?? true;
  const readinessScore = [
    cloneReady,
    capabilityManifestReady,
    runtimePolicyReady,
    statusContractReady
  ].filter(Boolean).length;

  let readinessStatus: ReleaseReadinessStatus = "not_ready";

  if (readinessScore === 4 && unresolvedMockFeatureCount === 0) {
    readinessStatus = "ready";
  } else if (readinessScore >= 2) {
    readinessStatus = "mostly_ready";
  }

  const contract: ReleaseContract = {
    agentId: state.agentId,
    department: state.department,
    releaseVersion: resolveReleaseVersion(options.releaseVersion),
    templateVersion: options.templateVersion,
    readinessStatus,
    releaseScopeSummary: `Release scope includes ${releaseScopeCount} sealed local marketing runtime areas spanning packaging, bootstrap, governance, content operations, readiness reporting, and local publish execution for the marketing department agent.`,
    includedCapabilityCount,
    mockFeatureCount: unresolvedMockFeatureCount,
    knownLimitCount,
    checkedAt: now(),
    items,
    summaryLine: ""
  };

  contract.summaryLine = buildReleaseSummary(contract);

  return contract;
}
