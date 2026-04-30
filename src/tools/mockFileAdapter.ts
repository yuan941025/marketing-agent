import {
  ToolAdapterContract,
  ToolAdapterInput,
  ToolAdapterOutput
} from "../agent/types";
import { ToolAdapter } from "./toolAdapter";

function now(): string {
  return new Date().toISOString();
}

export class MockFileAdapter implements ToolAdapter {
  getContract(): ToolAdapterContract {
    return {
      key: "file",
      displayName: "Mock File Adapter",
      description: "Stores marketing artifacts in a mock file adapter contract.",
      supportedActions: ["write_brief", "store_output"]
    };
  }

  execute(input: ToolAdapterInput): ToolAdapterOutput {
    const contract = this.getContract();

    if (!contract.supportedActions.includes(input.action)) {
      return {
        adapterKey: "file",
        status: "failed",
        summary: `mock file adapter does not support action ${input.action}`,
        result: {
          supportedActions: contract.supportedActions
        },
        createdAt: now()
      };
    }

    const summary =
      input.action === "write_brief"
        ? "mock file adapter stored campaign brief"
        : "mock file adapter stored output artifact";

    return {
      adapterKey: "file",
      status: "success",
      summary,
      result: {
        action: input.action,
        taskId: input.taskId,
        payload: input.payload ?? {}
      },
      createdAt: now()
    };
  }
}

