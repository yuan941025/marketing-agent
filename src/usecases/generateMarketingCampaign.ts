export interface GenerateMarketingCampaignInput {
  productName?: string;
  productDescription?: string;
  targetAudience?: string;
  campaignGoal?: string;
  toneStyle?: string;
  platform?: string;
}

export interface StoryScript {
  sequence: number;
  opening: string;
  visualDirection: string;
  copy: string;
}

export interface PostingPlan {
  recommendedFormat: string;
  timing: string;
  sequence: string[];
  engagementPlan: string;
}

export interface ContentAngle {
  title: string;
  direction: string;
}

export interface PublishPayload {
  platform: string;
  productName: string;
  campaignTitle: string;
  caption: string;
  shortCaption: string;
  hashtags: string[];
  callToAction: string;
  storyScripts: StoryScript[];
  contentAngles: ContentAngle[];
  postingPlan: PostingPlan;
  status: "ready";
  createdAt: string;
}

export interface MarketingCampaignSuccess {
  status: "success";
  campaignTitle: string;
  mainCaption: string;
  shortCaption: string;
  storyScripts: StoryScript[];
  hashtags: string[];
  callToAction: string;
  postingPlan: PostingPlan;
  contentAngles: ContentAngle[];
  publishPayload: PublishPayload;
}

export interface MarketingCampaignFailure {
  status: "failed";
  errors: string[];
}

export type MarketingCampaignResult =
  | MarketingCampaignSuccess
  | MarketingCampaignFailure;

interface CampaignSignals {
  productName: string;
  productDescription: string;
  targetAudience: string;
  campaignGoal: string;
  toneStyle: string;
  platform: string;
  productTraits: string[];
  audienceTraits: string[];
  categoryTags: string[];
  sceneTags: string[];
  goalTheme: GoalTheme;
  tone: ToneProfile;
  platformLabel: string;
}

interface ToneProfile {
  mode: "premium" | "playful" | "lifestyle" | "direct";
  pace: "short" | "conversational";
  emoji: "" | "✨" | "↗";
  wording: {
    openingSoftener: string;
    actionVerb: string;
    productVerb: string;
  };
}

type GoalTheme =
  | "awareness"
  | "inquiry"
  | "conversion"
  | "engagement"
  | "brand";

const requiredFields: Array<keyof Omit<GenerateMarketingCampaignInput, "platform">> = [
  "productName",
  "productDescription",
  "targetAudience",
  "campaignGoal",
  "toneStyle"
];

const platformLabels: Record<string, string> = {
  instagram: "Instagram",
  "instagram_business": "Instagram",
  facebook: "Facebook",
  "facebook_page": "Facebook",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  email: "Email"
};

const commonHashtags = [
  "日常",
  "穿搭",
  "生活感",
  "新品上市",
  "質感生活",
  "通勤日常",
  "實用選物",
  "今日穿搭"
];

const categoryHashtagMap: Array<{ pattern: RegExp; tags: string[]; angle: string }> = [
  {
    pattern: /外套|防潑水|防水|雨|機能|jacket|coat|water/i,
    tags: ["機能外套", "通勤穿搭", "雨天穿搭", "輕量外套"],
    angle: "外出天氣不穩，也不用為了方便犧牲整體穿搭。"
  },
  {
    pattern: /杯|保溫|水壺|飲|bottle|cup/i,
    tags: ["保溫杯", "通勤好物", "辦公室日常", "補水習慣"],
    angle: "從通勤到辦公桌，一個順手的小物會默默改變一天的節奏。"
  },
  {
    pattern: /鞋|靴|sneaker|shoes/i,
    tags: ["日常鞋款", "通勤鞋", "走路日常", "穿搭細節"],
    angle: "真正會常穿的鞋，不只好看，也要能陪你走完整天。"
  },
  {
    pattern: /包|背包|袋|bag/i,
    tags: ["日常包款", "通勤包", "收納日常", "城市生活"],
    angle: "出門要帶的東西很多，包款的秩序感會直接影響心情。"
  },
  {
    pattern: /香|保養|乳|霜|skin|beauty/i,
    tags: ["保養日常", "質感保養", "生活儀式感", "肌膚保養"],
    angle: "保養不一定要很複雜，能穩定放進生活裡才是真的適合。"
  }
];

const sceneMap: Array<{ pattern: RegExp; scenes: string[] }> = [
  {
    pattern: /通勤|上班|都會|office|commute/i,
    scenes: ["出門趕車", "辦公室冷氣房", "下班順路買杯咖啡", "捷運月台"]
  },
  {
    pattern: /雨|防潑水|防水|午後|weather|water/i,
    scenes: ["午後突然變天", "小雨裡走一段路", "天氣預報不太穩的早上"]
  },
  {
    pattern: /健身|運動|gym|workout/i,
    scenes: ["健身後補水", "運動包裡的固定位置", "下班直接去運動"]
  },
  {
    pattern: /日常|生活|daily|everyday/i,
    scenes: ["週末短程外出", "平日隨手出門", "不想花太多時間搭配的早晨"]
  }
];

function cleanValue(value: string | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

function splitSignals(value: string): string[] {
  return value
    .split(/[,\u3001\uFF0C\u3002\uFF1B;\/|]+/u)
    .map((item) => item.trim())
    .filter(Boolean);
}

function uniqueItems(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of items) {
    const normalized = item.trim();
    const key = normalized.toLowerCase();
    if (!normalized || seen.has(key)) continue;
    seen.add(key);
    result.push(normalized);
  }

  return result;
}

function normalizePlatform(platform: string | undefined): string {
  const normalized = cleanValue(platform).toLowerCase();
  return normalized || "instagram";
}

function getPlatformLabel(platform: string): string {
  return platformLabels[platform] ?? platform;
}

function pickOne<T>(items: T[]): T {
  const index = Math.floor(Math.random() * items.length);
  return items[index];
}

function pickSome<T>(items: T[], count: number): T[] {
  const pool = [...items];
  const result: T[] = [];

  while (pool.length > 0 && result.length < count) {
    const index = Math.floor(Math.random() * pool.length);
    const [item] = pool.splice(index, 1);
    result.push(item);
  }

  return result;
}

function sanitizeHashtag(value: string): string {
  return value.replace(/[^\p{L}\p{N}]+/gu, "");
}

function inferGoalTheme(campaignGoal: string): GoalTheme {
  if (/詢問|私訊|諮詢|留言|lead|inquir/i.test(campaignGoal)) {
    return "inquiry";
  }
  if (/曝光|知名|上市|awareness|launch/i.test(campaignGoal)) {
    return "awareness";
  }
  if (/轉換|銷售|下單|購買|點擊|conversion|sale|click/i.test(campaignGoal)) {
    return "conversion";
  }
  if (/互動|收藏|分享|engagement/i.test(campaignGoal)) {
    return "engagement";
  }
  return "brand";
}

function inferToneProfile(toneStyle: string): ToneProfile {
  if (/高級|精緻|質感|精品|premium|minimal/i.test(toneStyle)) {
    return {
      mode: "premium",
      pace: "short",
      emoji: "",
      wording: {
        openingSoftener: "剛剛好",
        actionVerb: "詢問",
        productVerb: "放進"
      }
    };
  }

  if (/活潑|有趣|可愛|輕鬆|口語|fun|play/i.test(toneStyle)) {
    return {
      mode: "playful",
      pace: "conversational",
      emoji: "✨",
      wording: {
        openingSoftener: "很可以",
        actionVerb: "聊聊",
        productVerb: "帶上"
      }
    };
  }

  if (/生活|日常|溫暖|自然|情境|life/i.test(toneStyle)) {
    return {
      mode: "lifestyle",
      pace: "conversational",
      emoji: "↗",
      wording: {
        openingSoftener: "很順手",
        actionVerb: "問我們",
        productVerb: "放進"
      }
    };
  }

  return {
    mode: "direct",
    pace: "conversational",
    emoji: "",
    wording: {
      openingSoftener: "很實用",
      actionVerb: "了解",
      productVerb: "加入"
    }
  };
}

function inferCategoryTags(productName: string, productDescription: string): string[] {
  const source = `${productName} ${productDescription}`;
  const matchedTags = categoryHashtagMap
    .filter((item) => item.pattern.test(source))
    .flatMap((item) => item.tags);

  return uniqueItems(matchedTags.length > 0 ? matchedTags : ["新品推薦", "實用單品", "生活選物"]);
}

function inferSceneTags(input: Required<GenerateMarketingCampaignInput>): string[] {
  const source = [
    input.productName,
    input.productDescription,
    input.targetAudience,
    input.campaignGoal
  ].join(" ");

  const matchedScenes = sceneMap
    .filter((item) => item.pattern.test(source))
    .flatMap((item) => item.scenes);

  return uniqueItems(
    matchedScenes.length > 0 ? matchedScenes : ["平日出門前", "日常使用時", "週末短程外出"]
  );
}

function buildSignals(input: Required<GenerateMarketingCampaignInput>): CampaignSignals {
  const productTraits = uniqueItems(splitSignals(input.productDescription));
  const audienceTraits = uniqueItems(splitSignals(input.targetAudience));

  return {
    ...input,
    productTraits,
    audienceTraits,
    categoryTags: inferCategoryTags(input.productName, input.productDescription),
    sceneTags: inferSceneTags(input),
    goalTheme: inferGoalTheme(input.campaignGoal),
    tone: inferToneProfile(input.toneStyle),
    platformLabel: getPlatformLabel(input.platform)
  };
}

function validateInput(input: GenerateMarketingCampaignInput): string[] {
  return requiredFields
    .filter((field) => !cleanValue(input[field]))
    .map((field) => `${field} 為必要欄位，請提供完整內容。`);
}

function firstTrait(signals: CampaignSignals): string {
  return signals.productTraits[0] ?? signals.productDescription;
}

function secondTrait(signals: CampaignSignals): string {
  return signals.productTraits[1] ?? signals.categoryTags[0] ?? "日常好用";
}

function thirdTrait(signals: CampaignSignals): string {
  return signals.productTraits[2] ?? signals.sceneTags[0] ?? "生活情境";
}

function buildCampaignTitle(signals: CampaignSignals): string {
  const titleStyles = {
    premium: [
      `${signals.productName}，把日常需求收得更俐落`,
      `${signals.productName} 的日常使用提案`,
      `${signals.productName}：簡單，但很到位`
    ],
    playful: [
      `${signals.productName}，今天出門就想帶它`,
      `${signals.productName}：讓日常少一點麻煩`,
      `${signals.productName} 的順手生活提案`
    ],
    lifestyle: [
      `${signals.productName}，放進每天都用得到的場景`,
      `${signals.productName} 的生活感發文包`,
      `${signals.productName}：從日常細節開始`
    ],
    direct: [
      `${signals.productName} 的新品溝通重點`,
      `${signals.productName}，讓使用情境更清楚`,
      `${signals.productName} 的實用發文提案`
    ]
  };

  return pickOne(titleStyles[signals.tone.mode]);
}

function buildHook(signals: CampaignSignals): string {
  const scene = pickOne(signals.sceneTags);
  const trait = firstTrait(signals);
  const category = signals.categoryTags[0] ?? "單品";

  const hooks = {
    premium: [
      `${scene}，最怕的不是麻煩，是細節看起來不夠俐落。`,
      `有些日常單品，不需要很高調，但一用就知道差別。`,
      `想把${category}選好，重點其實是能不能自然放進每天。`
    ],
    playful: [
      `${scene}的時候，真的會想少帶一點麻煩。`,
      `如果每天都會用到，那就不要只求「差不多」。`,
      `${trait}這件事，平常沒感覺，用到的時候就很有感。`
    ],
    lifestyle: [
      `${scene}，會突然發現順手的東西很重要。`,
      `日常不用太複雜，能穩穩陪你出門就很好。`,
      `有些單品不是為了被注意，是為了讓一天更順。`
    ],
    direct: [
      `${scene}，最需要的是好用、好搭、不要多想。`,
      `選日常用品，真正重要的是用起來順不順。`,
      `${signals.productName} 想解決的，就是那些每天都會遇到的小麻煩。`
    ]
  };

  return pickOne(hooks[signals.tone.mode]);
}

function buildBodyLines(signals: CampaignSignals): string[] {
  const traitA = firstTrait(signals);
  const traitB = secondTrait(signals);
  const traitC = thirdTrait(signals);
  const audience = signals.audienceTraits[0] ?? signals.targetAudience;
  const scene = pickOne(signals.sceneTags);
  const bodyLineCount = signals.tone.pace === "short" ? 2 : 3;

  const requiredLine = {
    premium: `${signals.productName}把${traitA}和${traitB}收進同一個選擇，日常使用時不需要多想。`,
    playful: `${signals.productName} 的重點很直接：${traitA}，而且真的放進生活裡用得到。`,
    lifestyle: `${signals.productName} 把${traitA}和${traitB}放在一起，讓日常選擇變簡單。`,
    direct: `${signals.productName} 主打${traitA}，重點是好理解，也好使用。`
  };

  const optionalLines = {
    premium: [
      `不管是${scene}，還是臨時多一段行程，都能維持乾淨、從容的狀態。`,
      `適合${audience}，不需要解釋太多，細節自己會說話。`,
      `${traitC}不是額外加分，而是每天用起來會被記住的地方。`
    ],
    playful: [
      `${scene}、臨時外出、下班後接著跑行程，都不用一直重新整理自己。`,
      `如果你是${audience}，這種少一點煩躁的方便會很有感。`,
      `${traitB}加上${traitC}，不是華麗，是剛好解決日常小問題。`
    ],
    lifestyle: [
      `從${scene}到週末短程外出，它都能自然接住生活裡的不同節奏。`,
      `給${audience}：不用特別安排，也能用得順、看起來舒服。`,
      `${traitC}讓它不只是新品，而是會被反覆拿出來用的東西。`
    ],
    direct: [
      `像${scene}這種情境，最需要的就是穩定、方便、不增加負擔。`,
      `它適合${audience}，把${traitB}和${traitC}變成每天都能用上的細節。`,
      `不需要把話說滿，實際用起來順就是最大的理由。`
    ]
  };

  return [
    requiredLine[signals.tone.mode],
    ...pickSome(optionalLines[signals.tone.mode], bodyLineCount - 1)
  ];
}

function buildCtaOptions(signals: CampaignSignals): string[] {
  const product = signals.productName;
  const actionWord = signals.tone.wording.actionVerb;
  const goalOptions: Record<GoalTheme, string[]> = {
    awareness: [
      `想看更多使用情境，可以私訊我們。`,
      `如果你也在找類似的日常選擇，可以先把這篇存起來。`,
      `想知道 ${product} 的細節，留言或私訊都可以。`
    ],
    inquiry: [
      `有興趣可以留言或私訊，我們會直接回你適合的選擇。`,
      `想看更多搭配可以私訊。`,
      `想試穿或確認細節，可以直接${actionWord}我們。`
    ],
    conversion: [
      `想看規格、顏色或購買方式，可以直接私訊。`,
      `如果剛好在找這類單品，可以點進去看完整資訊。`,
      `想知道哪一款適合你，留言或私訊都可以。`
    ],
    engagement: [
      `你最常在哪個情境用到它？留言跟我們說。`,
      `想看哪一種使用方式，可以留言告訴我們。`,
      `有興趣可以先收藏，之後慢慢看細節。`
    ],
    brand: [
      `想了解更多，可以私訊我們。`,
      `喜歡這種日常感，可以追蹤後續內容。`,
      `有想問的細節，留言或私訊都可以。`
    ]
  };

  return pickSome(goalOptions[signals.goalTheme], 3);
}

function buildMainCaption(signals: CampaignSignals): string {
  const hook = buildHook(signals);
  const body = buildBodyLines(signals).join("\n");
  const closing = pickOne(buildCtaOptions(signals));
  const emoji = signals.tone.mode === "playful" ? ` ${signals.tone.emoji}` : "";

  return `${hook}${emoji}\n\n${body}\n\n${closing}`;
}

function buildShortCaption(signals: CampaignSignals): string {
  const trait = firstTrait(signals);
  const category = signals.categoryTags[0] ?? "日常單品";
  const options = [
    `${trait}，日常更順手`,
    `${category}，剛好接住日常`,
    `少一點麻煩，多一點從容`,
    `出門前，選它就好`,
    `日常需要的，剛剛好`
  ];

  const caption = pickOne(options);
  return caption.length > 25 ? caption.slice(0, 24) : caption;
}

function buildStoryScripts(signals: CampaignSignals): StoryScript[] {
  const scene = pickOne(signals.sceneTags);
  const traitA = firstTrait(signals);
  const traitB = secondTrait(signals);
  const action = pickOne(buildCtaOptions(signals));

  return [
    {
      sequence: 1,
      opening: "1️⃣ 引起注意",
      visualDirection: `用 ${scene} 的自然畫面開場，不需要太滿，保留一點生活感。`,
      copy: pickOne([
        `${scene}的時候，你是不是也會希望東西簡單一點、好用一點？`,
        `每天都會遇到的小麻煩，通常不是大事，但很影響心情。`,
        `有些單品平常安靜，用到的時候才知道它有多重要。`
      ])
    },
    {
      sequence: 2,
      opening: "2️⃣ 商品出現",
      visualDirection: `帶到 ${signals.productName} 的細節，重點放在${traitA}與${traitB}。`,
      copy: pickOne([
        `${signals.productName} 把${traitA}做成可以每天使用的狀態，不用特別想也搭得上。`,
        `它不是很誇張的新品，但${traitA}和${traitB}會讓你真的願意反覆使用。`,
        `把 ${signals.productName} 放進日常，最有感的是${traitA}，也少了很多臨時應付。`
      ])
    },
    {
      sequence: 3,
      opening: "3️⃣ 行動",
      visualDirection: `最後停在商品近景或使用畫面，搭配私訊、留言或連結入口。`,
      copy: action
    }
  ];
}

function buildHashtags(signals: CampaignSignals): string[] {
  const productTags = [signals.productName, ...signals.productTraits.slice(0, 3)];
  const audienceTags = signals.audienceTraits.slice(0, 2);
  const midTags = signals.categoryTags;
  const goalTags: Record<GoalTheme, string[]> = {
    awareness: ["新品上市", "新品推薦", "生活選物"],
    inquiry: ["私訊詢問", "穿搭詢問", "商品資訊"],
    conversion: ["商品推薦", "質感選物", "入手清單"],
    engagement: ["日常分享", "穿搭靈感", "留言互動"],
    brand: ["品牌日常", "生活提案", "質感日常"]
  };

  const tags = uniqueItems([
    ...pickSome(commonHashtags, 4),
    ...midTags,
    ...goalTags[signals.goalTheme],
    ...productTags,
    ...audienceTags
  ])
    .map(sanitizeHashtag)
    .filter(Boolean);

  return uniqueItems(tags)
    .slice(0, 15)
    .map((tag) => `#${tag}`);
}

function buildCallToAction(signals: CampaignSignals): string {
  return buildCtaOptions(signals)
    .map((item, index) => `${index + 1}. ${item}`)
    .join("\n");
}

function buildPostingPlan(signals: CampaignSignals): PostingPlan {
  const platformFormat: Record<string, string> = {
    instagram: "主貼文用 3-5 張輪播圖，限動補上近拍與情境問答。",
    "instagram_business": "主貼文用 3-5 張輪播圖，限動補上近拍與情境問答。",
    facebook: "以情境圖文為主，留言區補充規格與購買資訊。",
    "facebook_page": "以情境圖文為主，留言區補充規格與購買資訊。",
    tiktok: "用 8-12 秒短影音開場，前 3 秒先丟出使用情境。",
    linkedin: "用品牌觀點切入，搭配產品細節與使用者情境。",
    email: "用一封新品信拆成情境、賣點與行動入口三段。"
  };

  const timingOptions = {
    premium: [
      "週二或週四晚上 8-10 點發主貼文，週末早上補一則情境限動。",
      "新品首週先發主貼文，隔天晚上 9 點用限動回答常見問題。"
    ],
    playful: [
      "晚上 8-10 點發主貼文，隔天中午用限動做投票或問答。",
      "每週 3 次：一則情境、一則細節、一則互動回覆。"
    ],
    lifestyle: [
      "週三晚上 8-10 點發主貼文，週末用生活情境補第二波觸及。",
      "每週 3 次：主貼文、限動近拍、使用情境延伸。"
    ],
    direct: [
      "晚上 8-10 點發主貼文，24 小時內用限動補充細節與入口。",
      "每週 3 次固定節奏：新品介紹、情境使用、問題回覆。"
    ]
  };

  const scene = pickOne(signals.sceneTags);
  const trait = firstTrait(signals);

  return {
    recommendedFormat:
      platformFormat[signals.platform] ?? `${signals.platformLabel} 原生圖文搭配短內容延伸。`,
    timing: pickOne(timingOptions[signals.tone.mode]),
    sequence: [
      `第一篇主貼文：用「${scene}」作為開頭，讓使用者先進入情境。`,
      `第二波限動：拍 ${signals.productName} 的${trait}細節，加一個簡短問答。`,
      `第三波互動：收集留言或私訊問題，再整理成下一則內容。`
    ],
    engagementPlan:
      "發文後前 2 小時優先回覆留言與私訊；隔天把常見問題整理成限動，延長內容壽命。"
  };
}

function buildContentAngles(signals: CampaignSignals): ContentAngle[] {
  const traitA = firstTrait(signals);
  const traitB = secondTrait(signals);
  const scenes = pickSome(signals.sceneTags, 3);
  const categoryAngle =
    categoryHashtagMap.find((item) =>
      item.pattern.test(`${signals.productName} ${signals.productDescription}`)
    )?.angle ?? "把產品放回真實生活裡，讓使用者先理解自己什麼時候會需要它。";

  return [
    {
      title: `${scenes[0] ?? "通勤"}情境`,
      direction: `從${scenes[0] ?? "日常使用"}切入，先講遇到的麻煩，再讓 ${signals.productName} 自然出現。`
    },
    {
      title: `${traitA}使用感`,
      direction: `不要只寫功能，改成描述${traitA}在一天裡帶來的實際感受。`
    },
    {
      title: `${traitB}搭配`,
      direction: `${categoryAngle} 視覺上可搭配近拍、全身或桌面情境，讓內容更像真實分享。`
    }
  ];
}

function buildPublishPayload(
  signals: CampaignSignals,
  campaignTitle: string,
  mainCaption: string,
  shortCaption: string,
  storyScripts: StoryScript[],
  hashtags: string[],
  callToAction: string,
  postingPlan: PostingPlan,
  contentAngles: ContentAngle[]
): PublishPayload {
  return {
    platform: signals.platform,
    productName: signals.productName,
    campaignTitle,
    caption: mainCaption,
    shortCaption,
    hashtags,
    callToAction,
    storyScripts,
    contentAngles,
    postingPlan,
    status: "ready",
    createdAt: new Date().toISOString()
  };
}

export function generateMarketingCampaign(
  input: GenerateMarketingCampaignInput
): MarketingCampaignResult {
  const errors = validateInput(input);
  if (errors.length > 0) {
    return {
      status: "failed",
      errors
    };
  }

  const normalizedInput: Required<GenerateMarketingCampaignInput> = {
    productName: cleanValue(input.productName),
    productDescription: cleanValue(input.productDescription),
    targetAudience: cleanValue(input.targetAudience),
    campaignGoal: cleanValue(input.campaignGoal),
    toneStyle: cleanValue(input.toneStyle),
    platform: normalizePlatform(input.platform)
  };

  const signals = buildSignals(normalizedInput);
  const campaignTitle = buildCampaignTitle(signals);
  const mainCaption = buildMainCaption(signals);
  const shortCaption = buildShortCaption(signals);
  const storyScripts = buildStoryScripts(signals);
  const hashtags = buildHashtags(signals);
  const callToAction = buildCallToAction(signals);
  const postingPlan = buildPostingPlan(signals);
  const contentAngles = buildContentAngles(signals);
  const publishPayload = buildPublishPayload(
    signals,
    campaignTitle,
    mainCaption,
    shortCaption,
    storyScripts,
    hashtags,
    callToAction,
    postingPlan,
    contentAngles
  );

  return {
    status: "success",
    campaignTitle,
    mainCaption,
    shortCaption,
    storyScripts,
    hashtags,
    callToAction,
    postingPlan,
    contentAngles,
    publishPayload
  };
}
