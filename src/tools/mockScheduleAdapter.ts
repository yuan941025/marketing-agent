import {
  ToolAdapterContract,
  ToolAdapterInput,
  ToolAdapterOutput
} from "../agent/types";
import { ToolAdapter } from "./toolAdapter";

function now(): string {
  return new Date().toISOString();
}

export class MockScheduleAdapter implements ToolAdapter {
  getContract(): ToolAdapterContract {
    return {
      key: "schedule",
      displayName: "Mock Schedule Adapter",
      description: "Reserves follow-up slots through a mock schedule adapter contract.",
      supportedActions: ["create_followup_slot", "reserve_campaign_window"]
    };
  }

  execute(input: ToolAdapterInput): ToolAdapterOutput {
    const contract = this.getContract();

    if (!contract.supportedActions.includes(input.action)) {
      return {
        adapterKey: "schedule",
        status: "failed",
        summary: `mock schedule adapter does not support action ${input.action}`,
        result: {
          supportedActions: contract.supportedActions
        },
        createdAt: now()
      };
    }

    const summary =
      input.action === "reserve_campaign_window"
        ? "mock schedule adapter reserved campaign window"
        : "mock schedule adapter created follow-up slot";

    return {
      adapterKey: "schedule",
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

