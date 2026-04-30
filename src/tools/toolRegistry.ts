import { ToolHandler, ToolPayload, ToolResult } from "../agent/types";
import {
  createDefaultToolAdapterRegistry,
  ToolAdapterRegistry
} from "./toolAdapterRegistry";

export class ToolRegistry {
  private readonly tools = new Map<string, ToolHandler>();
  private readonly adapterRegistry: ToolAdapterRegistry;

  constructor(adapterRegistry = createDefaultToolAdapterRegistry()) {
    this.adapterRegistry = adapterRegistry;
  }

  register(name: string, handler: ToolHandler): void {
    this.tools.set(name, handler);
  }

  listTools(): string[] {
    const registeredHandlers = Array.from(this.tools.keys());
    const adapterKeys = this.adapterRegistry.listAdapters().map((adapter) => adapter.key);

    return Array.from(new Set([...adapterKeys, ...registeredHandlers]));
  }

  async execute(name: string, payload: ToolPayload): Promise<ToolResult> {
    const tool = this.tools.get(name);

    if (tool) {
      return tool(payload);
    }

    const fallbackActionMap: Record<string, string> = {
      file: "store_output",
      notify: "send_internal_notice",
      schedule: "reserve_campaign_window"
    };
    const action =
      typeof payload.action === "string" && payload.action.length > 0
        ? payload.action
        : fallbackActionMap[name] ?? "unknown_action";
    const adapterOutput = this.adapterRegistry.executeAdapter({
      adapterKey: name as "file" | "notify" | "schedule",
      taskId: typeof payload.taskId === "string" ? payload.taskId : undefined,
      action,
      payload,
      createdAt: new Date().toISOString()
    });

    return {
      toolName: adapterOutput.adapterKey,
      ok: adapterOutput.status === "success",
      message: adapterOutput.summary,
      data: adapterOutput.result ?? {},
      executedAt: adapterOutput.createdAt
    };
  }
}

export function createDefaultToolRegistry(): ToolRegistry {
  return new ToolRegistry();
}
