import type {
  MarketingAutoPublishDemoResult,
  MarketingContentStrengtheningDemoResult
} from "./types";

export type MarketingDemoStatus = "ready";

export interface MarketingCampaignSummary {
  title: string;
  summary: string;
  targetAudience: string;
  positioning: string;
  mainMessage: string;
}

export interface MarketingContentPlanItem {
  id: string;
  channel: string;
  title: string;
  message: string;
  callToAction: string;
  format: string;
}

export interface MarketingChannelPlanItem {
  channel: string;
  purpose: string;
  contentFocus: string;
  readiness: MarketingDemoStatus;
}

export interface MarketingScheduleItem {
  id: string;
  timing: string;
  channel: string;
  action: string;
  owner: string;
  status: MarketingDemoStatus;
}

export interface MarketingNextAction {
  id: string;
  label: string;
  owner: string;
  status: MarketingDemoStatus;
}

export interface MarketingHandoffSummary {
  targetTeam: string;
  summary: string;
  leadSignal: string;
  recommendedAction: string;
  assets: string[];
}

export interface MarketingAgentDemoOutput {
  department: "Marketing";
  productName: "AgentSpace";
  brand: "Origin AI";
  status: MarketingDemoStatus;
  campaignSummary: MarketingCampaignSummary;
  contentPlan: MarketingContentPlanItem[];
  channelPlan: MarketingChannelPlanItem[];
  schedule: MarketingScheduleItem[];
  nextActions: MarketingNextAction[];
  handoff: MarketingHandoffSummary;
  generatedAt: string;
}

export function buildMarketingAgentDemoOutput(input: {
  contentDemo: MarketingContentStrengtheningDemoResult;
  autoPublishDemo: MarketingAutoPublishDemoResult;
  generatedAt?: string;
}): MarketingAgentDemoOutput {
  const { contentDemo, autoPublishDemo } = input;
  const draftId = contentDemo.contentDraft.contentDraftId;
  const publishCandidateId = contentDemo.publishCandidate.publishCandidateId;
  const publishExecutionId = autoPublishDemo.publishExecution.publishExecutionId;
  const receiptId = autoPublishDemo.publishReceipt.publishReceiptId;

  return {
    department: "Marketing",
    productName: "AgentSpace",
    brand: "Origin AI",
    status: "ready",
    campaignSummary: {
      title: "AgentSpace 新品詢問轉換行銷方案",
      summary:
        "Marketing Agent 已完成可展示的活動摘要、內容節奏、發布排程與銷售交接資料，可直接提供給公司控制台展示。",
      targetAudience:
        "正在評估 AgentSpace 的中小型團隊、營運主管與需要加速內容產出的品牌負責人",
      positioning:
        "以 Origin AI 的 AI 公司工作流為核心，呈現 AgentSpace 從內容規劃到銷售交接的一站式部門成果。",
      mainMessage:
        "AgentSpace 幫團隊把行銷企劃、內容發布與後續跟進串成可執行流程。"
    },
    contentPlan: [
      {
        id: "content-plan-hero-post",
        channel: "Facebook 粉絲專頁",
        title: "AgentSpace 問題切入貼文",
        message:
          "用團隊每天重複處理行銷、銷售與營運工作的痛點切入，說明 AgentSpace 如何讓部門成果集中呈現。",
        callToAction: "邀請有導入需求的團隊留下需求情境，交由後續銷售跟進。",
        format: "主視覺貼文搭配短文案"
      },
      {
        id: "content-plan-proof-post",
        channel: "Instagram 商業帳號",
        title: "Origin AI 部門成果展示",
        message:
          "用三段式圖文呈現 Marketing Agent 已能完成摘要、排程、發布紀錄與交接資料。",
        callToAction: "引導使用者查看 AgentSpace 如何把部門工作變成可追蹤成果。",
        format: "輪播圖文"
      },
      {
        id: "content-plan-followup-email",
        channel: "Email 電子報",
        title: "AgentSpace 導入說明信",
        message:
          "整理 AI 公司部門化工作流的價值，提供給已表達興趣的名單作為下一步溝通素材。",
        callToAction: "邀請名單回覆目前最需要自動化的部門流程。",
        format: "短版電子報"
      }
    ],
    channelPlan: [
      {
        channel: "Facebook 粉絲專頁",
        purpose: "取得第一波產品詢問",
        contentFocus: "痛點切入、部門成果展示、導入情境",
        readiness: "ready"
      },
      {
        channel: "Instagram 商業帳號",
        purpose: "提升 Origin AI 與 AgentSpace 的可視化印象",
        contentFocus: "成果截點、流程節奏、產品使用情境",
        readiness: "ready"
      },
      {
        channel: "Email 電子報",
        purpose: "承接已表達興趣的潛在客戶",
        contentFocus: "導入價值、下一步問題、銷售交接線索",
        readiness: "ready"
      }
    ],
    schedule: [
      {
        id: contentDemo.queueItem.queueItemId,
        timing: "下一個工作日上午",
        channel: "Facebook 粉絲專頁",
        action: "發布 AgentSpace 問題切入貼文",
        owner: "Marketing",
        status: "ready"
      },
      {
        id: publishCandidateId,
        timing: "發布後同日午後",
        channel: "Instagram 商業帳號",
        action: "延伸發布部門成果展示內容",
        owner: "Marketing",
        status: "ready"
      },
      {
        id: publishExecutionId,
        timing: "收集詢問後二十四小時內",
        channel: "Sales handoff",
        action: "彙整詢問訊號並交接銷售跟進",
        owner: "Marketing",
        status: "ready"
      }
    ],
    nextActions: [
      {
        id: "next-action-review-copy",
        label: "確認 AgentSpace 對外主訊息與視覺素材",
        owner: "Marketing",
        status: "ready"
      },
      {
        id: "next-action-publish",
        label: "依排程發布第一波內容並保存發布紀錄",
        owner: "Marketing",
        status: "ready"
      },
      {
        id: "next-action-handoff",
        label: "把留言、回覆與詢問需求整理給銷售團隊",
        owner: "Marketing",
        status: "ready"
      }
    ],
    handoff: {
      targetTeam: "Sales",
      summary:
        "Marketing Agent 已準備 AgentSpace 首波活動訊息、內容排程與發布紀錄，銷售團隊可依詢問情境接續溝通。",
      leadSignal:
        "潛在客戶主動描述目前想自動化的部門流程，或詢問 AgentSpace 是否能協助行銷、銷售與營運協作。",
      recommendedAction:
        "銷售團隊優先回覆具體需求情境，確認公司規模、現有流程與希望先導入的部門。",
      assets: [draftId, publishCandidateId, publishExecutionId, receiptId]
    },
    generatedAt: input.generatedAt ?? new Date().toISOString()
  };
}
