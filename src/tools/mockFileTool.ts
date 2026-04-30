import { ToolHandler } from "../agent/types";

export const mockFileTool: ToolHandler = async (payload) => {
  return {
    toolName: "file",
    ok: true,
    message: "Mock file tool executed.",
    data: {
      action: "mock_file_write",
      payload
    },
    executedAt: new Date().toISOString()
  };
};
