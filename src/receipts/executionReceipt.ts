import { randomUUID } from "crypto";
import { ExecutionReceipt } from "../agent/types";

interface CreateExecutionReceiptInput {
  taskId: string;
  stepId: string;
  toolName?: string;
  status: string;
  summary: string;
  eventType?: string;
}

export function createExecutionReceipt(
  input: CreateExecutionReceiptInput
): ExecutionReceipt {
  return {
    receiptId: `receipt-${randomUUID()}`,
    taskId: input.taskId,
    stepId: input.stepId,
    toolName: input.toolName,
    status: input.status,
    summary: input.summary,
    eventType: input.eventType ?? "step_execution",
    createdAt: new Date().toISOString()
  };
}
