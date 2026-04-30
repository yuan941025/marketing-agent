import { randomUUID } from "crypto";
import {
  DepartmentHandoffContract,
  MarketingAgentState
} from "../agent/types";

function now(): string {
  return new Date().toISOString();
}

export function createHandoffContract(
  state: MarketingAgentState,
  input: Omit<
    DepartmentHandoffContract,
    "id" | "validationStatus" | "createdAt" | "updatedAt"
  >
): DepartmentHandoffContract {
  const timestamp = now();
  const contract: DepartmentHandoffContract = {
    id: `handoff-contract-${randomUUID()}`,
    ...input,
    validationStatus: "draft",
    createdAt: timestamp,
    updatedAt: timestamp
  };

  state.handoffContracts.push(contract);

  return contract;
}

function updateContractStatus(
  state: MarketingAgentState,
  contractId: string,
  status: DepartmentHandoffContract["validationStatus"]
): DepartmentHandoffContract {
  const contract = state.handoffContracts.find((item) => item.id === contractId);

  if (!contract) {
    throw new Error(`Handoff contract not found: ${contractId}`);
  }

  contract.validationStatus = status;
  contract.updatedAt = now();
  return contract;
}

export function markContractValidated(
  state: MarketingAgentState,
  contractId: string
): DepartmentHandoffContract {
  return updateContractStatus(state, contractId, "validated");
}

export function markContractInvalid(
  state: MarketingAgentState,
  contractId: string
): DepartmentHandoffContract {
  return updateContractStatus(state, contractId, "invalid");
}

export function markContractQueued(
  state: MarketingAgentState,
  contractId: string
): DepartmentHandoffContract {
  return updateContractStatus(state, contractId, "queued");
}

export function getContractByTaskId(
  state: MarketingAgentState,
  taskId: string
): DepartmentHandoffContract | undefined {
  return [...state.handoffContracts].reverse().find((item) => item.taskId === taskId);
}

export function listContracts(
  state: MarketingAgentState
): DepartmentHandoffContract[] {
  return state.handoffContracts;
}
