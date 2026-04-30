import {
  AgentOutputBundle,
  CampaignBrief,
  CampaignMessageDraft,
  ChannelPlan,
  MarketingAgentState,
  SalesHandoffNote
} from "../agent/types";

export function createEmptyOutputBundle(): AgentOutputBundle {
  return {
    briefs: [],
    messageDrafts: [],
    channelPlans: [],
    salesHandoffNotes: []
  };
}

export function appendBrief(state: MarketingAgentState, brief: CampaignBrief): void {
  state.outputs.briefs.push(brief);
}

export function appendMessageDraft(
  state: MarketingAgentState,
  draft: CampaignMessageDraft
): void {
  state.outputs.messageDrafts.push(draft);
}

export function appendChannelPlan(state: MarketingAgentState, plan: ChannelPlan): void {
  state.outputs.channelPlans.push(plan);
}

export function appendSalesHandoffNote(
  state: MarketingAgentState,
  note: SalesHandoffNote
): void {
  state.outputs.salesHandoffNotes.push(note);
}

export function getTaskOutputs(state: MarketingAgentState, taskId: string) {
  return {
    briefs: state.outputs.briefs.filter((item) => item.taskId === taskId),
    messageDrafts: state.outputs.messageDrafts.filter((item) => item.taskId === taskId),
    channelPlans: state.outputs.channelPlans.filter((item) => item.taskId === taskId),
    salesHandoffNotes: state.outputs.salesHandoffNotes.filter((item) => item.taskId === taskId)
  };
}

export function getAttachedOutputIds(state: MarketingAgentState, taskId: string): string[] {
  const taskOutputs = getTaskOutputs(state, taskId);

  return [
    ...taskOutputs.briefs.map((item) => item.id),
    ...taskOutputs.messageDrafts.map((item) => item.id),
    ...taskOutputs.channelPlans.map((item) => item.id),
    ...taskOutputs.salesHandoffNotes.map((item) => item.id)
  ];
}
