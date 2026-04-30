import {
  AgentBootstrapConfig,
  AgentBootstrapResult,
  AgentCapabilityKey,
  DepartmentProfile,
  MarketingAgentState
} from "./types";

function now(): string {
  return new Date().toISOString();
}

function getEnabledFeatures(config: AgentBootstrapConfig): string[] {
  return [
    config.enableQueue ? "task_queue" : null,
    config.enableBoundary ? "action_boundary" : null,
    config.enableHandoffContract ? "handoff_contract" : null,
    config.enableCycleMemory ? "operating_cycle_memory" : null,
    config.enableTemplateCompliance ? "template_compliance" : null
  ].filter((item): item is string => Boolean(item));
}

function getLoadedCapabilities(
  profile: DepartmentProfile,
  config: AgentBootstrapConfig
): AgentCapabilityKey[] {
  return profile.capabilityPreset.filter((capability) => {
    switch (capability) {
      case "task_queue":
        return config.enableQueue;
      case "action_boundary":
        return config.enableBoundary;
      case "handoff_contract":
        return config.enableHandoffContract;
      case "operating_cycle_memory":
        return config.enableCycleMemory;
      default:
        return true;
    }
  });
}

export function createBootstrapConfig(
  input: Partial<AgentBootstrapConfig> = {}
): AgentBootstrapConfig {
  return {
    agentId: input.agentId ?? "marketing-agent-v1",
    department: input.department ?? "marketing",
    profileId: input.profileId ?? "marketing-department-profile",
    enableCycleMemory: input.enableCycleMemory ?? true,
    enableQueue: input.enableQueue ?? true,
    enableBoundary: input.enableBoundary ?? true,
    enableHandoffContract: input.enableHandoffContract ?? true,
    enableTemplateCompliance: input.enableTemplateCompliance ?? true,
    bootstrapNote: input.bootstrapNote,
    createdAt: input.createdAt ?? now()
  };
}

export function bootstrapDepartmentAgent(
  state: MarketingAgentState,
  config: AgentBootstrapConfig,
  profile: DepartmentProfile
): AgentBootstrapResult {
  const loadedCapabilities = getLoadedCapabilities(profile, config);
  const enabledFeatures = getEnabledFeatures(config);
  const result: AgentBootstrapResult = {
    agentId: config.agentId,
    department: config.department,
    profileId: profile.id,
    loadedCapabilities,
    enabledFeatures,
    bootstrapSummary:
      `Bootstrapped ${profile.department} department agent with ` +
      `${enabledFeatures.join(", ").replace(/_/g, " ")} enabled.`,
    createdAt: now()
  };

  state.agentId = config.agentId;
  state.bootstrapConfig = config;
  state.activeDepartmentProfile = profile;
  state.bootstrapHistory.push(result);
  state.updatedAt = now();

  return result;
}

export function getLatestBootstrapResult(
  state: MarketingAgentState
): AgentBootstrapResult | null {
  return state.bootstrapHistory[state.bootstrapHistory.length - 1] ?? null;
}
