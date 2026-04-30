import {
  ToolAdapterContract,
  ToolAdapterInput,
  ToolAdapterOutput
} from "../agent/types";

export interface ToolAdapter {
  getContract(): ToolAdapterContract;
  execute(input: ToolAdapterInput): ToolAdapterOutput;
}

