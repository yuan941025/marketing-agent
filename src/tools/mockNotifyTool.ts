import { ToolHandler } from "../agent/types";

export const mockNotifyTool: ToolHandler = async (payload) => {
  return {
    toolName: "notify",
    ok: true,
    message: "Mock notify tool executed.",
    data: {
      action: "mock_internal_notification",
      payload
    },
    executedAt: new Date().toISOString()
  };
};
