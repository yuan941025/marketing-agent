import {
  AgentCapabilityKey,
  AgentDepartment,
  DepartmentProfile
} from "./types";

function now(): string {
  return new Date().toISOString();
}

function getBaseCapabilityPreset(): AgentCapabilityKey[] {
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

function getDefaultHandoffTarget(department: AgentDepartment): AgentDepartment {
  switch (department) {
    case "marketing":
      return "sales";
    case "sales":
      return "finance";
    case "finance":
      return "general_affairs";
    case "operations":
      return "general_affairs";
    case "general_affairs":
    default:
      return "general_affairs";
  }
}

export function getBaseDepartmentProfile(
  department: AgentDepartment
): DepartmentProfile {
  const timestamp = now();

  return {
    id: `${department}-department-profile`,
    department,
    displayName: `${department.replace("_", " ")} department agent`,
    defaultHandoffTarget: getDefaultHandoffTarget(department),
    capabilityPreset: getBaseCapabilityPreset(),
    requiredOutputTypes: ["department_output_bundle"],
    approvalPolicyPreset: {
      approvalActionTypes: ["approval_submission"],
      deniedActionTypes: ["unknown_action"]
    },
    outputPreset: {
      briefTitlePrefix: department
        .split("_")
        .map((segment) => segment[0].toUpperCase() + segment.slice(1))
        .join(" "),
      defaultChannels: ["email"],
      defaultCallToAction: "Review the latest department deliverable"
    },
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function getMarketingDepartmentProfile(): DepartmentProfile {
  const baseProfile = getBaseDepartmentProfile("marketing");

  return {
    ...baseProfile,
    id: "marketing-department-profile",
    displayName: "Marketing Department Agent",
    defaultHandoffTarget: "sales",
    requiredOutputTypes: [
      "campaign_brief",
      "campaign_message_draft",
      "channel_plan",
      "sales_handoff_note"
    ],
    approvalPolicyPreset: {
      approvalActionTypes: ["approval_submission"],
      deniedActionTypes: ["unknown_action"]
    },
    outputPreset: {
      briefTitlePrefix: "Marketing",
      defaultChannels: ["email", "facebook", "landing_page"],
      defaultCallToAction: "Book a product demo"
    },
    updatedAt: now()
  };
}

export function listSupportedDepartmentProfileSeeds(): AgentDepartment[] {
  return [
    "marketing",
    "sales",
    "finance",
    "operations",
    "general_affairs"
  ];
}

export function resolveDepartmentProfile(
  profile?: DepartmentProfile | null
): DepartmentProfile {
  return profile ?? getMarketingDepartmentProfile();
}
