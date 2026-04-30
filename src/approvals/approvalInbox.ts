import { ApprovalItem, ApprovalSession, MarketingAgentState } from "../agent/types";
import {
  getGateByApprovalSessionId,
  reopenGate,
  resolveGateApproved,
  resolveGateDenied
} from "../boundary/executionGate";
import {
  approveTask,
  markTaskRejected,
  markTaskRevisionRequested,
  markTaskWaitingApproval
} from "../lifecycle/taskLifecycle";
import {
  createApprovalSession,
  getPendingSessions,
  getSessionById,
  getSessionByTaskId,
  markApproved,
  markRejected,
  markRevisionRequested,
  resubmitSession,
  syncApprovalViews
} from "./approvalSession";

const defaultReviewer = "marketing_director_mock";
const defaultRequestedBy = "marketing_agent_v1";

export function requestApprovalSession(
  state: MarketingAgentState,
  taskId: string,
  action: string,
  requestSummary: string
): ApprovalSession {
  const session = createApprovalSession(
    state,
    taskId,
    action,
    requestSummary,
    defaultRequestedBy
  );

  markTaskWaitingApproval(state, taskId);
  syncApprovalViews(state);

  return session;
}

export function approveSession(
  state: MarketingAgentState,
  sessionId: string,
  reviewer = defaultReviewer,
  note = "Approved"
): ApprovalSession {
  const session = markApproved(state, sessionId, reviewer, note);
  const gate = getGateByApprovalSessionId(state, session.id);

  if (gate) {
    resolveGateApproved(state, gate.id);
  }

  approveTask(state, session.taskId);
  syncApprovalViews(state);
  return session;
}

export function rejectSession(
  state: MarketingAgentState,
  sessionId: string,
  reviewer = defaultReviewer,
  note = "Rejected"
): ApprovalSession {
  const session = markRejected(state, sessionId, reviewer, note);
  const gate = getGateByApprovalSessionId(state, session.id);

  if (gate) {
    resolveGateDenied(state, gate.id);
  }

  markTaskRejected(state, session.taskId);
  syncApprovalViews(state);
  return session;
}

export function requestRevision(
  state: MarketingAgentState,
  sessionId: string,
  reviewer = defaultReviewer,
  note = "Revision requested"
): ApprovalSession {
  const session = markRevisionRequested(state, sessionId, reviewer, note);
  markTaskRevisionRequested(state, session.taskId);
  syncApprovalViews(state);
  return session;
}

export function resubmitPendingRevision(
  state: MarketingAgentState,
  sessionId: string,
  note: string
): ApprovalSession {
  const session = resubmitSession(state, sessionId, note);
  const gate = getGateByApprovalSessionId(state, session.id);

  if (gate) {
    reopenGate(state, gate.id);
  }

  markTaskWaitingApproval(state, session.taskId);
  syncApprovalViews(state);
  return session;
}

export function listPendingApprovalSessions(
  state: MarketingAgentState
): ApprovalSession[] {
  return getPendingSessions(state);
}

export function createApproval(
  state: MarketingAgentState,
  taskId: string,
  action: string
): ApprovalItem {
  const session = requestApprovalSession(state, taskId, action, `${action} request`);
  const view = state.approvals.find((item) => item.sessionId === session.id);

  if (!view) {
    throw new Error(`Approval view not found for session: ${session.id}`);
  }

  return view;
}

export function approveApproval(
  state: MarketingAgentState,
  approvalId: string
): ApprovalItem {
  const session = approveSession(state, approvalId);
  const view = state.approvals.find((item) => item.sessionId === session.id);

  if (!view) {
    throw new Error(`Approval view not found for session: ${session.id}`);
  }

  return view;
}

export function rejectApproval(
  state: MarketingAgentState,
  approvalId: string
): ApprovalItem {
  const session = rejectSession(state, approvalId);
  const view = state.approvals.find((item) => item.sessionId === session.id);

  if (!view) {
    throw new Error(`Approval view not found for session: ${session.id}`);
  }

  return view;
}

export function listPendingApprovals(state: MarketingAgentState): ApprovalItem[] {
  syncApprovalViews(state);
  return state.approvals.filter(
    (item) => item.status === "pending" || item.status === "resubmitted"
  );
}

export function getApprovalSessionByTaskId(
  state: MarketingAgentState,
  taskId: string
): ApprovalSession | undefined {
  return getSessionByTaskId(state, taskId);
}

export function getApprovalSessionById(
  state: MarketingAgentState,
  sessionId: string
): ApprovalSession | undefined {
  return getSessionById(state, sessionId);
}
