import { CycleSnapshot, MarketingAgentState } from "../agent/types";

export function createCycleSnapshot(
  state: MarketingAgentState,
  cycleId: string
): CycleSnapshot {
  return {
    cycleId,
    capturedAt: new Date().toISOString(),
    activeTaskId: state.activeTaskId,
    queueSummary: {
      total: state.taskQueue.length,
      queued: state.taskQueue.filter((item) => item.queueStatus === "queued").length,
      active: state.taskQueue.filter((item) => item.queueStatus === "active").length,
      blocked: state.taskQueue.filter((item) => item.queueStatus === "blocked").length,
      completed: state.taskQueue.filter((item) => item.queueStatus === "completed").length
    },
    taskIds: state.tasks.map((task) => task.id),
    pendingApprovalSessionIds: state.approvalSessions
      .filter(
        (session) => session.status === "pending" || session.status === "resubmitted"
      )
      .map((session) => session.id),
    openExecutionGateIds: state.executionGates
      .filter((gate) => gate.status === "open")
      .map((gate) => gate.id),
    queuedHandoffContractIds: state.handoffContracts
      .filter((contract) => contract.validationStatus === "queued")
      .map((contract) => contract.id),
    outputCounts: {
      briefs: state.outputs.briefs.length,
      messageDrafts: state.outputs.messageDrafts.length,
      channelPlans: state.outputs.channelPlans.length,
      salesHandoffNotes: state.outputs.salesHandoffNotes.length
    }
  };
}
