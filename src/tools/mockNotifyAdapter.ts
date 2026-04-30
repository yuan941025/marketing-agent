import {
  ToolAdapterContract,
  ToolAdapterInput,
  ToolAdapterOutput
} from "../agent/types";
import { ToolAdapter } from "./toolAdapter";

function now(): string {
  return new Date().toISOString();
}

export class MockNotifyAdapter implements ToolAdapter {
  getContract(): ToolAdapterContract {
    return {
      key: "notify",
      displayName: "Mock Notify Adapter",
      description: "Sends internal notifications through a mock notify adapter contract.",
      supportedActions: ["send_internal_notice", "notify_review_ready"]
    };
  }

  execute(input: ToolAdapterInput): ToolAdapterOutput {
    const contract = this.getContract();

    if (!contract.supportedActions.includes(input.action)) {
      return {
        adapterKey: "notify",
        status: "failed",
        summary: `mock notify adapter does not support action ${input.action}`,
        result: {
          supportedActions: contract.supportedActions
        },
        createdAt: now()
      };
    }

    const summary =
      input.action === "notify_review_ready"
        ? "mock notify adapter sent internal review notice"
        : "mock notify adapter sent internal notice";

    return {
      adapterKey: "notify",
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

