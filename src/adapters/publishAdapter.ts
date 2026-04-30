import type { PublishPayload } from "../usecases/generateMarketingCampaign";

export type SupportedPublishPlatform =
  | "instagram"
  | "instagram_business"
  | "facebook"
  | "facebook_page"
  | "tiktok"
  | "linkedin"
  | "email"
  | string;

export interface PublishAdapterPayload extends PublishPayload {
  platform: SupportedPublishPlatform;
}

export interface PublishAdapterResult {
  status: "ready";
  platform: SupportedPublishPlatform;
  acceptedAt: string;
  nextAction: string;
  payload: PublishAdapterPayload;
}

export function publishMarketingContent(
  payload: PublishAdapterPayload
): PublishAdapterResult {
  return {
    status: "ready",
    platform: payload.platform,
    acceptedAt: new Date().toISOString(),
    nextAction: `Connect ${payload.platform} publishing credentials and submit the prepared payload.`,
    payload
  };
}
