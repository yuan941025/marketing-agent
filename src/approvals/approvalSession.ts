import { randomUUID } from "crypto";
import {
  ApprovalDecisionRecord,
  ApprovalDecisionStatus,
  ApprovalItem,
  ApprovalSession,
  MarketingAgentState
} from "../agent/types";

function now(): string {
  return new Date().toISOString();
}

export function syncApprovalViews(state: MarketingAgentState): void {
  state.approvals = state.approvalSessions.map((session): ApprovalItem => {
    const latestDecision = session.history[session.history.length - 1];

    return {
      id: session.id,
      sessionId: session.id,
      taskId: session.taskId,
      action: session.action,
      status: session.status,
      createdAt: session.createdAt,
      decidedAt:
        latestDecision &&
        latestDecision.decisionStatus !== "pending" &&
        latestDecision.decisionStatus !== "resubmitted"
          ? latestDecision.createdAt
          : undefined
    };
  });

  state.pendingApprovals = state.approvalSessions
    .filter((session) => session.status === "pending" || session.status === "resubmitted")
    .map((session) => session.action);
}

export function getSessionById(
  state: MarketingAgentState,
  sessionId: string
): ApprovalSession | undefined {
  return state.approvalSessions.find((session) => session.id === sessionId);
}

export function getSessionByTaskId(
  state: MarketingAgentState,
  taskId: string
): ApprovalSession | undefined {
  return [...state.approvalSessions].reverse().find((session) => session.taskId === taskId);
}

export function addDecisionRecord(
  state: MarketingAgentState,
  sessionId: string,
  record: Omit<ApprovalDecisionRecord, "id" | "sessionId" | "taskId" | "action" | "createdAt">
): ApprovalDecisionRecord {
  const session = getSessionById(state, sessionId);

  if (!session) {
    throw new Error(`Approval session not found: ${sessionId}`);
  }

  const decisionRecord: ApprovalDecisionRecord = {
    id: `approval-record-${randomUUID()}`,
    sessionId: session.id,
    taskId: session.taskId,
    action: session.action,
    reviewer: record.reviewer,
    decisionStatus: record.decisionStatus,
    note: record.note,
    createdAt: now()
  };

  session.history.push(decisionRecord);
  state.approvalHistory.push(decisionRecord);
  session.latestNote = record.note;
  session.updatedAt = decisionRecord.createdAt;
  syncApprovalViews(state);

  return decisionRecord;
}

export function createApprovalSession(
  state: MarketingAgentState,
  taskId: string,
  action: string,
  requestSummary: string,
  requestedBy: string
): ApprovalSession {
  const existing = getSessionByTaskId(state, taskId);

  if (existing) {
    syncApprovalViews(state);
    return existing;
  }

  const timestamp = now();
  const session: ApprovalSession = {
    id: `approval-session-${randomUUID()}`,
    taskId,
    action,
    status: "pending",
    requestSummary,
    requestedBy,
    currentRound: 1,
    latestNote: requestSummary,
    history: [],
    createdAt: timestamp,
    updatedAt: timestamp
  };

  state.approvalSessions.push(session);

  addDecisionRecord(state, session.id, {
    reviewer: requestedBy,
    decisionStatus: "pending",
    note: requestSummary
  });

  syncApprovalViews(state);

  return session;
}

function setSessionStatus(
  state: MarketingAgentState,
  sessionId: string,
  reviewer: string,
  decisionStatus: ApprovalDecisionStatus,
  note: string
): ApprovalSession {
  const session = getSessionById(state, sessionId);

  if (!session) {
    throw new Error(`Approval session not found: ${sessionId}`);
  }

  session.status = decisionStatus;
  addDecisionRecord(state, sessionId, {
    reviewer,
    decisionStatus,
    note
  });

  return session;
}

export function markApproved(
  state: MarketingAgentState,
  sessionId: string,
  reviewer: string,
  note: string
): ApprovalSession {
  return setSessionStatus(state, sessionId, reviewer, "approved", note);
}

export function markRejected(
  state: MarketingAgentState,
  sessionId: string,
  reviewer: string,
  note: string
): ApprovalSession {
  return setSessionStatus(state, sessionId, reviewer, "rejected", note);
}

export function markRevisionRequested(
  state: MarketingAgentState,
  sessionId: string,
  reviewer: string,
  note: string
): ApprovalSession {
  return setSessionStatus(state, sessionId, reviewer, "revision_requested", note);
}

export function resubmitSession(
  state: MarketingAgentState,
  sessionId: string,
  note: string
): ApprovalSession {
  const session = getSessionById(state, sessionId);

  if (!session) {
    throw new Error(`Approval session not found: ${sessionId}`);
  }

  session.currentRound += 1;
  session.status = "resubmitted";
  addDecisionRecord(state, sessionId, {
    reviewer: session.requestedBy,
    decisionStatus: "resubmitted",
    note
  });

  return session;
}

export function getPendingSessions(state: MarketingAgentState): ApprovalSession[] {
  syncApprovalViews(state);
  return state.approvalSessions.filter(
    (session) => session.status === "pending" || session.status === "resubmitted"
  );
}
