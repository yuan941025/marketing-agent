import { publishMarketingContent } from "../adapters/publishAdapter";
import { generateMarketingCampaign } from "../usecases/generateMarketingCampaign";

declare const process: { exitCode?: number };

const campaign = generateMarketingCampaign({
  productName: "Urban Light 防潑水機能外套",
  productDescription: "輕量、防潑水、適合通勤與日常穿搭",
  targetAudience: "25-35 歲重視質感與機能的都會男女",
  campaignGoal: "提升新品上市曝光與私訊詢問",
  toneStyle: "俐落、高級、帶一點生活感",
  platform: "instagram"
});

if (campaign.status === "success") {
  publishMarketingContent(campaign.publishPayload);
}

if (campaign.status === "failed") {
  process.exitCode = 1;
}

console.log(JSON.stringify(campaign, null, 2));
