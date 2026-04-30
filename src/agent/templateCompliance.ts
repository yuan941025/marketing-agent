import {
  AgentCapabilityKey,
  AgentTemplateContract,
  MarketingAgentState,
  TemplateComplianceItem,
  TemplateComplianceReport
} from "./types";

function methodExists(agent: object, methodName: string): boolean {
  return typeof (agent as Record<string, unknown>)[methodName] === "function";
}

function evaluateStateField(
  state: MarketingAgentState,
  fieldName: string
): TemplateComplianceItem {
  const passed = fieldName in state;

  return {
    key: fieldName,
    category: "state",
    passed,
    detail: passed ? `state.${fieldName} exists` : `state.${fieldName} missing`
  };
}

function evaluateCapability(
  declaredCapabilities: AgentCapabilityKey[],
  capability: AgentCapabilityKey
): TemplateComplianceItem {
  const passed = declaredCapabilities.includes(capability);

  return {
    key: capability,
    category: "capability",
    passed,
    detail: passed
      ? `capability ${capability} declared`
      : `capability ${capability} not declared`
  };
}

function evaluateMethod(agent: object, methodName: string): TemplateComplianceItem {
  const passed = methodExists(agent, methodName);

  return {
    key: methodName,
    category: "method",
    passed,
    detail: passed
      ? `method ${methodName} available`
      : `method ${methodName} missing`
  };
}

function evaluateSupportRequirement(
  agent: object,
  state: MarketingAgentState,
  requirement: string
): TemplateComplianceItem {
  if (requirement.startsWith("state.")) {
    const fieldName = requirement.replace("state.", "");
    const passed = fieldName in state;

    return {
      key: requirement,
      category: "support",
      passed,
      detail: passed
        ? `${requirement} available`
        : `${requirement} missing`
    };
  }

  if (requirement.startsWith("method.")) {
    const methodName = requirement.replace("method.", "");
    const passed = methodExists(agent, methodName);

    return {
      key: requirement,
      category: "support",
      passed,
      detail: passed
        ? `support ${methodName} available`
        : `support ${methodName} missing`
    };
  }

  return {
    key: requirement,
    category: "support",
    passed: false,
    detail: `unsupported requirement format: ${requirement}`
  };
}

export function evaluateTemplateCompliance(
  agent: object,
  state: MarketingAgentState,
  template: AgentTemplateContract,
  declaredCapabilities: AgentCapabilityKey[]
): TemplateComplianceReport {
  const stateItems = template.requiredStateFields.map((fieldName) =>
    evaluateStateField(state, fieldName)
  );
  const capabilityItems = template.requiredCapabilities.map((capability) =>
    evaluateCapability(declaredCapabilities, capability)
  );
  const methodItems = template.requiredMethods.map((methodName) =>
    evaluateMethod(agent, methodName)
  );
  const supportItems = [
    ...template.requiredHandoffSupport,
    ...template.requiredBoundarySupport,
    ...template.requiredCycleSupport
  ].map((requirement) => evaluateSupportRequirement(agent, state, requirement));

  const items = [
    ...stateItems,
    ...capabilityItems,
    ...methodItems,
    ...supportItems
  ];

  return {
    templateId: template.id,
    agentId: state.agentId,
    department: state.department,
    overallPassed: items.every((item) => item.passed),
    checkedAt: new Date().toISOString(),
    items
  };
}
