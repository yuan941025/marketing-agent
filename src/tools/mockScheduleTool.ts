import { ToolHandler } from "../agent/types";

export const mockScheduleTool: ToolHandler = async (payload) => {
  return {
    toolName: "schedule",
    ok: true,
    message: "Mock schedule tool executed.",
    data: {
      action: "mock_schedule_block",
      payload
    },
    executedAt: new Date().toISOString()
  };
};
