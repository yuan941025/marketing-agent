import {
  ToolAdapterContract,
  ToolAdapterInput,
  ToolAdapterOutput
} from "../agent/types";
import { ToolAdapter } from "./toolAdapter";
import { MockFileAdapter } from "./mockFileAdapter";
import { MockNotifyAdapter } from "./mockNotifyAdapter";
import { MockScheduleAdapter } from "./mockScheduleAdapter";

function now(): string {
  return new Date().toISOString();
}

export class ToolAdapterRegistry {
  private readonly adapters = new Map<ToolAdapterContract["key"], ToolAdapter>();

  registerAdapter(adapter: ToolAdapter): void {
    this.adapters.set(adapter.getContract().key, adapter);
  }

  getAdapter(key: ToolAdapterContract["key"]): ToolAdapter | undefined {
    return this.adapters.get(key);
  }

  listAdapters(): ToolAdapterContract[] {
    return Array.from(this.adapters.values()).map((adapter) => adapter.getContract());
  }

  listAdapterKeys(): ToolAdapterContract["key"][] {
    return this.listAdapters().map((adapter) => adapter.key);
  }

  executeAdapter(input: ToolAdapterInput): ToolAdapterOutput {
    const adapter = this.getAdapter(input.adapterKey);

    if (!adapter) {
      return {
        adapterKey: input.adapterKey,
        status: "failed",
        summary: `tool adapter not registered: ${input.adapterKey}`,
        result: {
          action: input.action
        },
        createdAt: now()
      };
    }

    return adapter.execute(input);
  }
}

export function createDefaultToolAdapterRegistry(): ToolAdapterRegistry {
  const registry = new ToolAdapterRegistry();

  registry.registerAdapter(new MockFileAdapter());
  registry.registerAdapter(new MockNotifyAdapter());
  registry.registerAdapter(new MockScheduleAdapter());

  return registry;
}
