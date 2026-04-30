import {
  CloneReadinessContract,
  CloneReadinessItem,
  CloneReadinessStatus,
  MarketingAgentState
} from "./types";

function now(): string {
  return new Date().toISOString();
}

function createItem(
  key: string,
  category: CloneReadinessItem["category"],
  summary: string,
  actionRequired: boolean
): CloneReadinessItem {
  return {
    key,
    category,
    summary,
    actionRequired
  };
}

export function buildCloneReadinessItems(
  _state: MarketingAgentState
): CloneReadinessItem[] {
  return [
    createItem(
      "persistent_state_contract",
      "reusable_foundation",
      "Persistent state contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "task_lifecycle_contract",
      "reusable_foundation",
      "Task lifecycle contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "approval_session_contract",
      "reusable_foundation",
      "Approval session contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "queue_auto_continue_contract",
      "reusable_foundation",
      "Queue auto-continue contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "action_boundary_contract",
      "reusable_foundation",
      "Action boundary contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "handoff_contract",
      "reusable_foundation",
      "Handoff contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "operating_cycle_memory_contract",
      "reusable_foundation",
      "Operating cycle memory contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "template_contract",
      "reusable_foundation",
      "Template contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "bootstrap_profile_contract",
      "reusable_foundation",
      "Bootstrap and profile contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "agent_status_contract",
      "reusable_foundation",
      "Agent status contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "supervisor_intake_contract",
      "reusable_foundation",
      "Supervisor intake contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "inter_agent_intake_contract",
      "reusable_foundation",
      "Inter-agent intake contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "tool_adapter_contract",
      "reusable_foundation",
      "Tool adapter contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "capability_manifest_contract",
      "reusable_foundation",
      "Capability manifest contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "runtime_policy_contract",
      "reusable_foundation",
      "Runtime policy contract is reusable as shared department-agent foundation.",
      false
    ),
    createItem(
      "marketing_department_profile",
      "marketing_specific",
      "Marketing department profile must be replaced when cloning to another department.",
      true
    ),
    createItem(
      "marketing_output_preset",
      "marketing_specific",
      "Marketing output preset must be replaced when cloning to another department.",
      true
    ),
    createItem(
      "marketing_default_handoff_target_sales",
      "marketing_specific",
      "Marketing default handoff target to sales is marketing-specific and must be reviewed for clones.",
      true
    ),
    createItem(
      "marketing_runtime_policy_defaults",
      "marketing_specific",
      "Marketing runtime policy defaults are marketing-specific and must be replaced for the target department.",
      true
    ),
    createItem(
      "marketing_demo_content_examples",
      "marketing_specific",
      "Marketing demo content examples must be replaced when cloning to another department.",
      true
    ),
    createItem(
      "rename_agent_identity",
      "required_clone_step",
      "Agent identity must be renamed for the target department clone.",
      true
    ),
    createItem(
      "replace_department_profile",
      "required_clone_step",
      "Department profile must be reviewed and replaced for the target department.",
      true
    ),
    createItem(
      "replace_runtime_policy",
      "required_clone_step",
      "Runtime policy must be reviewed and replaced for the target department.",
      true
    ),
    createItem(
      "replace_output_preset",
      "required_clone_step",
      "Output preset must be replaced for the target department.",
      true
    ),
    createItem(
      "replace_handoff_target",
      "required_clone_step",
      "Handoff target must be reviewed and replaced for the target department.",
      true
    ),
    createItem(
      "replace_marketing_specific_demo_content",
      "required_clone_step",
      "Marketing-specific demo content must be replaced for the target department.",
      true
    ),
    createItem(
      "review_allowed_intake_source_departments",
      "required_clone_step",
      "Allowed intake source departments must be reviewed for the target department.",
      true
    ),
    createItem(
      "review_allowed_supervisor_commands",
      "required_clone_step",
      "Allowed supervisor commands must be reviewed for the target department.",
      true
    ),
    createItem(
      "verify_tool_adapter_usage_for_target_department",
      "required_clone_step",
      "Tool adapter usage must be verified for the target department.",
      true
    )
  ];
}

export function buildCloneReadinessSummary(
  contract: CloneReadinessContract
): string {
  if (contract.readinessStatus === "ready") {
    return `Marketing Agent is clone-ready with ${contract.reusableFoundationCount} reusable foundation items and ${contract.requiredCloneStepCount} required clone steps.`;
  }

  if (contract.readinessStatus === "mostly_ready") {
    return `Marketing Agent is mostly ready to clone with ${contract.reusableFoundationCount} reusable foundation items and ${contract.requiredCloneStepCount} required clone steps.`;
  }

  return "Marketing Agent is not ready to clone because core reusable foundation items are missing.";
}

export function buildCloneReadinessContract(
  state: MarketingAgentState,
  options: {
    templateVersion?: string;
  } = {}
): CloneReadinessContract {
  const items = buildCloneReadinessItems(state);
  const reusableFoundationCount = items.filter(
    (item) => item.category === "reusable_foundation"
  ).length;
  const marketingSpecificCount = items.filter(
    (item) => item.category === "marketing_specific"
  ).length;
  const requiredCloneStepCount = items.filter(
    (item) => item.category === "required_clone_step"
  ).length;

  let readinessStatus: CloneReadinessStatus = "not_ready";

  if (reusableFoundationCount >= 15 && requiredCloneStepCount >= 5) {
    readinessStatus = "ready";
  } else if (reusableFoundationCount >= 10 && requiredCloneStepCount >= 3) {
    readinessStatus = "mostly_ready";
  }

  const contract: CloneReadinessContract = {
    agentId: state.agentId,
    department: state.department,
    templateVersion: options.templateVersion,
    readinessStatus,
    reusableFoundationCount,
    marketingSpecificCount,
    requiredCloneStepCount,
    checkedAt: now(),
    items,
    summaryLine: ""
  };

  contract.summaryLine = buildCloneReadinessSummary(contract);

  return contract;
}
