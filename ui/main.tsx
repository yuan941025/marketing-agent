import React from "react";
import { createRoot } from "react-dom/client";
import {
  Check,
  ChevronDown,
  Clipboard,
  Copy,
  Hash,
  Layers,
  Loader2,
  Lock,
  Mail,
  Megaphone,
  Rocket,
  Share2,
  Sparkles,
  Wand2,
  X
} from "lucide-react";
import {
  generateMarketingCampaign,
  type GenerateMarketingCampaignInput,
  type MarketingCampaignSuccess
} from "../src/usecases/generateMarketingCampaign";
import "./styles.css";

type FormState = Required<GenerateMarketingCampaignInput> & {
  extraRequest: string;
  referenceCopy: string;
};

type FormField = keyof FormState;

const DAILY_FREE_LIMIT = 2;
const USER_EMAIL_KEY = "ma_user_email";
const USER_ID_KEY = "ma_user_id";

const emptyInput: FormState = {
  productName: "",
  productDescription: "",
  campaignGoal: "",
  targetAudience: "",
  toneStyle: "",
  platform: "instagram",
  extraRequest: "",
  referenceCopy: ""
};

const sampleInput: FormState = {
  productName: "Urban Light 防潑水機能外套",
  productDescription: "輕量、防潑水，適合通勤、日常穿搭與午後短程外出。",
  campaignGoal: "提升新品上市曝光與私訊詢問",
  targetAudience: "25-35 歲重視質感與機能的都會男女",
  toneStyle: "俐落、高級、帶一點生活感",
  platform: "instagram",
  extraRequest: "主貼文要像真人分享，不要太促銷。",
  referenceCopy: ""
};

const showcasePackage: MarketingCampaignSuccess = {
  status: "success",
  campaignTitle: "Urban Light 防潑水機能外套：讓日常出門更從容",
  mainCaption:
    "早上出門前，最怕天氣看起來不穩，穿太厚又悶，穿太薄又怕突然下雨。\n\nUrban Light 防潑水機能外套把輕量、防潑水和俐落輪廓放在一起。通勤、買咖啡、下班臨時多走一段路，都不用一直重新整理自己。\n\n如果你也想找一件不搶戲、但每天都能派上用場的外套，可以私訊我們看更多細節。",
  shortCaption: "天氣不穩，也能從容出門",
  storyScripts: [
    {
      sequence: 1,
      opening: "1️⃣ 引起注意",
      visualDirection: "用通勤路上、天色陰陰的街景開場，畫面乾淨一點。",
      copy: "早上出門最怕天氣不上不下，穿錯一整天都不舒服。"
    },
    {
      sequence: 2,
      opening: "2️⃣ 商品出現",
      visualDirection: "帶到外套上身、袖口與布料近拍，節奏不要太快。",
      copy: "Urban Light 很輕，外層有防潑水感，通勤和日常穿搭都能接得住。"
    },
    {
      sequence: 3,
      opening: "3️⃣ 行動",
      visualDirection: "最後停在全身穿搭與私訊入口。",
      copy: "想看顏色、尺寸或搭配方式，可以直接私訊我們。"
    }
  ],
  hashtags: [
    "#穿搭",
    "#日常",
    "#通勤穿搭",
    "#雨天穿搭",
    "#機能外套",
    "#輕量外套",
    "#質感生活",
    "#都會穿搭",
    "#新品上市",
    "#外套推薦",
    "#今日穿搭",
    "#私訊詢問"
  ],
  callToAction:
    "1. 想看更多穿搭可以私訊。\n2. 有興趣可以留言或私訊。\n3. 想試穿可以直接詢問。",
  postingPlan: {
    recommendedFormat: "主貼文用 4 張輪播圖：情境上身、布料近拍、通勤畫面、顏色選項。",
    timing: "晚上 8-10 點發布主貼文；每週 3 次延伸內容，隔天用限動補細節問答。",
    sequence: [
      "第一則主貼文：用天氣不穩的通勤情境開場。",
      "第二波限動：補上布料近拍、穿搭投票與尺寸詢問入口。",
      "第三波內容：整理私訊常見問題，做成下一篇穿搭建議。"
    ],
    engagementPlan: "發文後前 2 小時集中回覆留言與私訊；隔天晚上把常見問題整理成限動。"
  },
  contentAngles: [
    {
      title: "通勤情境",
      direction: "從天氣不穩、早上趕出門切入，讓外套自然出現。"
    },
    {
      title: "雨天使用",
      direction: "聚焦防潑水和輕量感，避免講得太技術。"
    },
    {
      title: "穿搭搭配",
      direction: "用全身照呈現俐落輪廓，搭配日常包款或通勤鞋。"
    }
  ],
  publishPayload: {
    platform: "instagram",
    productName: "Urban Light 防潑水機能外套",
    campaignTitle: "Urban Light 防潑水機能外套：讓日常出門更從容",
    caption:
      "早上出門前，最怕天氣看起來不穩，穿太厚又悶，穿太薄又怕突然下雨。\n\nUrban Light 防潑水機能外套把輕量、防潑水和俐落輪廓放在一起。通勤、買咖啡、下班臨時多走一段路，都不用一直重新整理自己。\n\n如果你也想找一件不搶戲、但每天都能派上用場的外套，可以私訊我們看更多細節。",
    shortCaption: "天氣不穩，也能從容出門",
    hashtags: [
      "#穿搭",
      "#日常",
      "#通勤穿搭",
      "#雨天穿搭",
      "#機能外套",
      "#輕量外套",
      "#質感生活",
      "#都會穿搭",
      "#新品上市",
      "#外套推薦",
      "#今日穿搭",
      "#私訊詢問"
    ],
    callToAction:
      "1. 想看更多穿搭可以私訊。\n2. 有興趣可以留言或私訊。\n3. 想試穿可以直接詢問。",
    storyScripts: [
      {
        sequence: 1,
        opening: "1️⃣ 引起注意",
        visualDirection: "用通勤路上、天色陰陰的街景開場，畫面乾淨一點。",
        copy: "早上出門最怕天氣不上不下，穿錯一整天都不舒服。"
      },
      {
        sequence: 2,
        opening: "2️⃣ 商品出現",
        visualDirection: "帶到外套上身、袖口與布料近拍，節奏不要太快。",
        copy: "Urban Light 很輕，外層有防潑水感，通勤和日常穿搭都能接得住。"
      },
      {
        sequence: 3,
        opening: "3️⃣ 行動",
        visualDirection: "最後停在全身穿搭與私訊入口。",
        copy: "想看顏色、尺寸或搭配方式，可以直接私訊我們。"
      }
    ],
    contentAngles: [
      {
        title: "通勤情境",
        direction: "從天氣不穩、早上趕出門切入，讓外套自然出現。"
      },
      {
        title: "雨天使用",
        direction: "聚焦防潑水和輕量感，避免講得太技術。"
      },
      {
        title: "穿搭搭配",
        direction: "用全身照呈現俐落輪廓，搭配日常包款或通勤鞋。"
      }
    ],
    postingPlan: {
      recommendedFormat: "主貼文用 4 張輪播圖：情境上身、布料近拍、通勤畫面、顏色選項。",
      timing: "晚上 8-10 點發布主貼文；每週 3 次延伸內容，隔天用限動補細節問答。",
      sequence: [
        "第一則主貼文：用天氣不穩的通勤情境開場。",
        "第二波限動：補上布料近拍、穿搭投票與尺寸詢問入口。",
        "第三波內容：整理私訊常見問題，做成下一篇穿搭建議。"
      ],
      engagementPlan: "發文後前 2 小時集中回覆留言與私訊；隔天晚上把常見問題整理成限動。"
    },
    status: "ready",
    createdAt: "2026-04-30T00:00:00.000Z"
  }
};

const platformOptions = [
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "tiktok", label: "TikTok" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "email", label: "Email" }
];

const exampleCases = [
  {
    category: "服飾",
    before: "新品外套上市，適合通勤穿搭。",
    after:
      "早上出門最怕天氣不上不下，Urban Light 把輕量、防潑水和俐落版型放在一起。通勤、買咖啡、下班多走一段路，都能維持乾淨舒服的狀態。想看顏色和尺寸，可以私訊我們。",
    hashtags: ["#通勤穿搭", "#機能外套", "#雨天穿搭", "#質感生活", "#新品上市", "#外套推薦"]
  },
  {
    category: "餐飲",
    before: "新推出午餐套餐，歡迎來店。",
    after:
      "中午只有一小時，也想好好吃一餐。今天的炙烤雞腿飯有熱湯、清爽配菜和剛好的醬香，適合想吃飽但不想太負擔的上班日。12 點前私訊可先幫你保留。",
    hashtags: ["#午餐推薦", "#上班族午餐", "#便當日常", "#今日午餐", "#餐盒", "#台北美食"]
  },
  {
    category: "美妝",
    before: "保濕精華新品上市，適合乾燥肌。",
    after:
      "換季時最有感的不是妝花了，是臉摸起來不夠穩。這款保濕精華質地很輕，洗完臉後一層就能把乾燥感壓下來，後續上妝也比較服貼。想知道膚質怎麼搭，可以留言問我們。",
    hashtags: ["#保濕精華", "#換季保養", "#乾燥肌", "#保養日常", "#底妝服貼", "#美妝新品"]
  }
];

function getTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function getUsageKey(): string {
  return `ma_usage_${getTodayKey()}`;
}

function readLocalStorage(key: string): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(key) ?? "";
}

function readUsageCount(): number {
  const value = Number(readLocalStorage(getUsageKey()));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function createUserId(email: string): string {
  const normalized = email.trim().toLowerCase();
  let hash = 0;
  for (let index = 0; index < normalized.length; index += 1) {
    hash = (hash * 31 + normalized.charCodeAt(index)) >>> 0;
  }
  return `ma_${hash.toString(36)}_${Date.now().toString(36)}`;
}

function buildGeneratorInput(form: FormState): Required<GenerateMarketingCampaignInput> {
  const additionalNotes = [form.extraRequest, form.referenceCopy]
    .map((item) => item.trim())
    .filter(Boolean)
    .join("；");

  return {
    productName: form.productName,
    productDescription: additionalNotes
      ? `${form.productDescription}；補充需求：${additionalNotes}`
      : form.productDescription,
    campaignGoal: form.campaignGoal || "提升新品上市曝光與詢問",
    targetAudience: form.targetAudience || "重視質感、效率與實用價值的潛在顧客",
    toneStyle: form.toneStyle || "清楚、可信賴、帶一點生活感",
    platform: form.platform || "instagram"
  };
}

function formatHashtags(result: MarketingCampaignSuccess): string {
  return result.hashtags.join(" ");
}

function formatStoryScripts(result: MarketingCampaignSuccess): string {
  return result.storyScripts
    .map((script) => `${script.opening}\n${script.copy}\n${script.visualDirection}`)
    .join("\n\n");
}

function formatPostingPlan(result: MarketingCampaignSuccess): string {
  return [
    `建議格式：${result.postingPlan.recommendedFormat}`,
    `時間與頻率：${result.postingPlan.timing}`,
    "發文節奏：",
    ...result.postingPlan.sequence.map((item, index) => `${index + 1}. ${item}`),
    `互動安排：${result.postingPlan.engagementPlan}`
  ].join("\n");
}

function formatAllPackage(result: MarketingCampaignSuccess): string {
  return [
    `主貼文\n${result.mainCaption}`,
    `Hashtag\n${formatHashtags(result)}`,
    `限動腳本\n${formatStoryScripts(result)}`,
    `發文建議\n${formatPostingPlan(result)}`
  ].join("\n\n---\n\n");
}

async function copyText(value: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

function Field({
  id,
  label,
  value,
  onChange,
  multiline = false,
  placeholder
}: {
  id: FormField;
  label: string;
  value: string;
  onChange: (field: FormField, value: string) => void;
  multiline?: boolean;
  placeholder: string;
}) {
  const commonProps = {
    id,
    value,
    placeholder,
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => onChange(id, event.target.value)
  };

  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      {multiline ? <textarea {...commonProps} rows={3} /> : <input {...commonProps} />}
    </label>
  );
}

function CopyButton({
  label,
  value,
  onCopied,
  strong = false
}: {
  label: string;
  value: string;
  onCopied: () => void;
  strong?: boolean;
}) {
  return (
    <button
      type="button"
      className={strong ? "copy-button strong-copy" : "copy-button"}
      onClick={async () => {
        await copyText(value);
        onCopied();
      }}
    >
      <Copy size={15} />
      {label}
    </button>
  );
}

function SectionHeader({
  icon,
  title,
  children
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="section-header">
      <div className="section-title">
        {icon}
        <h2>{title}</h2>
      </div>
      {children}
    </div>
  );
}

function LoginCard({
  userEmail,
  loginEmail,
  loginError,
  remaining,
  onLoginEmailChange,
  onLogin
}: {
  userEmail: string;
  loginEmail: string;
  loginError: string;
  remaining: number;
  onLoginEmailChange: (value: string) => void;
  onLogin: () => void;
}) {
  const isLoggedIn = Boolean(userEmail);

  return (
    <section className={isLoggedIn ? "login-card logged-in" : "login-card"}>
      <div className="login-heading">
        <div className="login-icon">
          <Mail size={18} />
        </div>
        <div>
          <span className="kicker">Account</span>
          <h2>{isLoggedIn ? "已登入" : "開始使用 Marketing Agent"}</h2>
          <p>
            {isLoggedIn
              ? userEmail
              : "輸入 Email 後即可使用今日免費生成額度。"}
          </p>
        </div>
      </div>
      {isLoggedIn ? (
        <div className="usage-pill">今日剩餘 {remaining}/{DAILY_FREE_LIMIT} 次</div>
      ) : (
        <div className="login-form">
          <label className="field" htmlFor="loginEmail">
            <span>Email</span>
            <input
              id="loginEmail"
              type="email"
              value={loginEmail}
              placeholder="you@example.com"
              onChange={(event) => onLoginEmailChange(event.target.value)}
            />
          </label>
          {loginError ? <p className="login-error">{loginError}</p> : null}
          <button type="button" className="sample-button featured-sample" onClick={onLogin}>
            開始使用
          </button>
        </div>
      )}
    </section>
  );
}

function LimitCard({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <section className="limit-card">
      <div className="limit-icon">
        <Lock size={20} />
      </div>
      <div>
        <h2>今日免費額度已用完</h2>
        <p>升級即可無限制生成與更多版本</p>
      </div>
      <button type="button" className="upgrade-button" onClick={onUpgrade}>
        升級（即將開放）
      </button>
    </section>
  );
}

function CaseExamples({ onCopied }: { onCopied: () => void }) {
  return (
    <section className="case-section" aria-label="使用範例">
      <div className="case-heading">
        <span className="kicker">Use cases</span>
        <h2>使用範例</h2>
        <p>從普通商品描述，轉成可以直接發的品牌貼文。</p>
      </div>
      <div className="case-grid">
        {exampleCases.map((item) => {
          const caseText = [
            `${item.category}案例`,
            `轉換前：${item.before}`,
            `轉換後：${item.after}`,
            item.hashtags.join(" ")
          ].join("\n\n");

          return (
            <article className="case-card" key={item.category}>
              <div className="case-topline">
                <span>{item.category}</span>
                <CopyButton label="複製此案例" value={caseText} onCopied={onCopied} />
              </div>
              <div className="case-compare">
                <span>轉換前</span>
                <p>{item.before}</p>
              </div>
              <div className="case-after">
                <span>轉換後</span>
                <p>{item.after}</p>
              </div>
              <div className="case-tags">
                {item.hashtags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function UpgradeModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <section className="upgrade-modal">
        <button type="button" className="modal-close" aria-label="關閉" onClick={onClose}>
          <X size={18} />
        </button>
        <div className="modal-badge">
          <Sparkles size={18} />
          Pro 即將開放
        </div>
        <h2>Pro 即將開放</h2>
        <ul>
          <li>無限制生成</li>
          <li>多版本文案</li>
          <li>範本記憶</li>
        </ul>
      </section>
    </div>
  );
}

function ResultsPackage({
  result,
  isShowcase,
  onCopied
}: {
  result: MarketingCampaignSuccess;
  isShowcase: boolean;
  onCopied: () => void;
}) {
  return (
    <section className="results-package">
      <div className="package-topbar">
        <div>
          <h2>{isShowcase ? "可直接發的示範發文包" : "你的完整發文包"}</h2>
          <p>
            {isShowcase
              ? "輸入商品資料，或套用範例，AI 會直接幫你整理完整發文內容。"
              : "主貼文、Hashtag、限動腳本與發文時間已整理好。"}
          </p>
        </div>
        <div className="topbar-actions">
          <span className={isShowcase ? "status-pill showcase-pill" : "status-pill"}>
            {isShowcase ? "示範內容" : "已生成，可直接複製發佈"}
          </span>
          <CopyButton
            label="複製全部發文包"
            value={formatAllPackage(result)}
            onCopied={onCopied}
            strong
          />
        </div>
      </div>

      <article className="post-card primary-result-card">
        <SectionHeader icon={<Megaphone size={21} />} title="主貼文">
          <CopyButton label="複製主貼文" value={result.mainCaption} onCopied={onCopied} strong />
        </SectionHeader>
        <div className="ig-preview">
          <div className="ig-header">
            <div className="ig-avatar">MA</div>
            <div>
              <strong>marketing.agent</strong>
              <span>AI content pack</span>
            </div>
          </div>
          <div className="ig-media">
            <Sparkles size={28} />
            <span>{result.publishPayload.productName}</span>
          </div>
          <div className="ig-caption">
            <p className="campaign-title">{result.campaignTitle}</p>
            <p className="main-caption">{result.mainCaption}</p>
            <div className="quick-caption">
              <span>短文案</span>
              <p>{result.shortCaption}</p>
            </div>
          </div>
        </div>
      </article>

      <div className="result-grid">
        <article className="post-card">
          <SectionHeader icon={<Hash size={18} />} title="Hashtag">
            <CopyButton label="複製 Hashtag" value={formatHashtags(result)} onCopied={onCopied} />
          </SectionHeader>
          <div className="hashtag-list">
            {result.hashtags.map((hashtag) => (
              <span key={hashtag}>{hashtag}</span>
            ))}
          </div>
        </article>

        <article className="post-card">
          <SectionHeader icon={<Layers size={18} />} title="限動腳本">
            <CopyButton
              label="複製限動腳本"
              value={formatStoryScripts(result)}
              onCopied={onCopied}
            />
          </SectionHeader>
          <div className="story-list">
            {result.storyScripts.map((script) => (
              <section key={script.sequence} className="story-item">
                <strong>{script.opening}</strong>
                <p>{script.copy}</p>
                <span>{script.visualDirection}</span>
              </section>
            ))}
          </div>
        </article>

        <article className="post-card strategy-card">
          <SectionHeader icon={<Clipboard size={18} />} title="發文建議">
            <CopyButton
              label="複製發文建議"
              value={formatPostingPlan(result)}
              onCopied={onCopied}
            />
          </SectionHeader>
          <div className="strategy-list">
            <div>
              <span>時間與頻率</span>
              <p>{result.postingPlan.timing}</p>
            </div>
            <div>
              <span>內容搭配</span>
              <p>{result.postingPlan.recommendedFormat}</p>
            </div>
            <div>
              <span>發文節奏</span>
              <p>{result.postingPlan.sequence.join(" ")}</p>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

function App() {
  const composerRef = React.useRef<HTMLFormElement | null>(null);
  const [form, setForm] = React.useState<FormState>(emptyInput);
  const [result, setResult] = React.useState<MarketingCampaignSuccess | null>(null);
  const [isAdvancedOpen, setIsAdvancedOpen] = React.useState(false);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);
  const [copyNotice, setCopyNotice] = React.useState("");
  const [shareNotice, setShareNotice] = React.useState("");
  const [loginEmail, setLoginEmail] = React.useState("");
  const [loginError, setLoginError] = React.useState("");
  const [userEmail, setUserEmail] = React.useState(() => readLocalStorage(USER_EMAIL_KEY));
  const [usageCount, setUsageCount] = React.useState(readUsageCount);
  const [isUpgradeOpen, setIsUpgradeOpen] = React.useState(false);

  const remaining = Math.max(0, DAILY_FREE_LIMIT - usageCount);
  const isLoggedIn = Boolean(userEmail);
  const isQuotaUsed = remaining <= 0;
  const isGenerateLocked = !isLoggedIn || isQuotaUsed || isGenerating;

  const updateField = (field: FormField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const showCopied = () => {
    setCopyNotice("已複製");
    window.setTimeout(() => setCopyNotice(""), 1800);
  };

  const applySample = () => {
    setForm(sampleInput);
    setHasError(false);
    setIsAdvancedOpen(true);
  };

  const scrollToComposer = () => {
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const shareCurrentPage = async () => {
    await copyText(window.location.href);
    setShareNotice("連結已複製");
    window.setTimeout(() => setShareNotice(""), 1800);
  };

  const handleLogin = () => {
    const email = loginEmail.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setLoginError("請輸入 Email 後開始使用。");
      return;
    }

    const userId = createUserId(email);
    window.localStorage.setItem(USER_EMAIL_KEY, email);
    window.localStorage.setItem(USER_ID_KEY, userId);
    setUserEmail(email);
    setLoginError("");
  };

  const generateContent = () => {
    if (!isLoggedIn || isQuotaUsed) return;

    setHasError(false);
    setCopyNotice("");
    setIsGenerating(true);

    window.setTimeout(() => {
      const nextResult = generateMarketingCampaign(buildGeneratorInput(form));
      setIsGenerating(false);

      if (nextResult.status === "failed") {
        setResult(null);
        setHasError(true);
        return;
      }

      const nextUsageCount = readUsageCount() + 1;
      window.localStorage.setItem(getUsageKey(), String(nextUsageCount));
      setUsageCount(nextUsageCount);
      setResult(nextResult);
    }, 420);
  };

  return (
    <main className="app-shell">
      <header className="top-nav">
        <div className="nav-brand">
          <Sparkles size={17} />
          Marketing Agent
        </div>
        <div className="share-wrap">
          {shareNotice ? <span className="share-feedback">{shareNotice}</span> : null}
          <button type="button" className="share-button" onClick={shareCurrentPage}>
            <Share2 size={16} />
            分享
          </button>
        </div>
      </header>

      <section className="hero-section">
        <div className="agent-badge">
          <Sparkles size={16} />
          Marketing Agent
        </div>
        <h1>Marketing Agent</h1>
        <p>不用思考，直接發。</p>
        <span className="hero-subtitle">上傳素材，AI 幫你產出完整發文內容。</span>
        <button type="button" className="hero-cta" onClick={scrollToComposer}>
          <Rocket size={19} />
          立即開始
        </button>
      </section>

      <section className="value-grid" aria-label="Marketing Agent value">
        <article className="value-card">
          <span>1️⃣</span>
          <h2>不用想</h2>
          <p>AI 幫你整理完整文案</p>
        </article>
        <article className="value-card">
          <span>2️⃣</span>
          <h2>不用改</h2>
          <p>直接可用的發文內容</p>
        </article>
        <article className="value-card">
          <span>3️⃣</span>
          <h2>不用慢</h2>
          <p>30 秒完成一篇貼文</p>
        </article>
      </section>

      <CaseExamples onCopied={showCopied} />

      <LoginCard
        userEmail={userEmail}
        loginEmail={loginEmail}
        loginError={loginError}
        remaining={remaining}
        onLoginEmailChange={setLoginEmail}
        onLogin={handleLogin}
      />

      <form
        className="composer-panel"
        ref={composerRef}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          generateContent();
        }}
      >
        <div className="composer-heading">
          <div>
            <span className="kicker">Start here</span>
            <h2>輸入商品，AI 幫你整理完整發文內容</h2>
          </div>
          <button type="button" className="sample-button featured-sample" onClick={applySample}>
            <Wand2 size={17} />
            套用完整範例
          </button>
        </div>

        <div className="steps-guide" aria-label="使用指引">
          <div>
            <span>1</span>
            輸入商品或套用範例
          </div>
          <div>
            <span>2</span>
            點「生成完整行銷發文包」
          </div>
          <div>
            <span>3</span>
            複製發佈
          </div>
        </div>

        <div className="core-fields">
          <Field
            id="productName"
            label="商品名稱"
            value={form.productName}
            onChange={updateField}
            placeholder="例如 Urban Light 防潑水機能外套"
          />
          <Field
            id="productDescription"
            label="商品描述"
            value={form.productDescription}
            onChange={updateField}
            multiline
            placeholder="輸入材質、特色、使用情境或主要賣點"
          />
          <Field
            id="campaignGoal"
            label="行銷目標"
            value={form.campaignGoal}
            onChange={updateField}
            placeholder="例如 新品曝光、私訊詢問、提升點擊"
          />
        </div>

        <details
          className="advanced-panel"
          open={isAdvancedOpen}
          onToggle={(event) => setIsAdvancedOpen(event.currentTarget.open)}
        >
          <summary>
            <span>進階選項</span>
            <ChevronDown size={18} />
          </summary>
          <div className="advanced-grid">
            <Field
              id="targetAudience"
              label="目標客群"
              value={form.targetAudience}
              onChange={updateField}
              placeholder="描述年齡、生活型態或購買動機"
            />
            <Field
              id="toneStyle"
              label="語氣風格"
              value={form.toneStyle}
              onChange={updateField}
              placeholder="例如 俐落、高級、生活感"
            />
            <label className="field" htmlFor="platform">
              <span>平台</span>
              <select
                id="platform"
                value={form.platform}
                onChange={(event) => updateField("platform", event.target.value)}
              >
                {platformOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <Field
              id="extraRequest"
              label="補充需求"
              value={form.extraRequest}
              onChange={updateField}
              placeholder="例如 強調限量、避免太促銷、加入門市資訊"
            />
            <Field
              id="referenceCopy"
              label="範本 / 舊文案"
              value={form.referenceCopy}
              onChange={updateField}
              multiline
              placeholder="可貼上既有文案，讓輸出更接近品牌語氣"
            />
          </div>
        </details>

        {hasError ? (
          <div className="error-box" role="alert">
            生成失敗，請補充商品資訊或再試一次。
          </div>
        ) : null}

        {!isLoggedIn ? (
          <div className="locked-hint">請先輸入 Email 開始使用，登入後即可生成。</div>
        ) : null}

        {isLoggedIn && isQuotaUsed ? <LimitCard onUpgrade={() => setIsUpgradeOpen(true)} /> : null}

        <button className="primary-button" type="submit" disabled={isGenerateLocked}>
          {isGenerating ? (
            <>
              <Loader2 className="spin" size={22} />
              AI 正在整理行銷內容…
            </>
          ) : (
            <>
              <Rocket size={22} />
              生成完整行銷發文包
            </>
          )}
        </button>
        <div className="trust-lines" aria-label="信任列">
          <span>30 秒產出完整發文內容</span>
          <span>主貼文 / 限動 / Hashtag / 發文時間建議</span>
          <span>可直接複製發佈</span>
        </div>
      </form>

      <section className="results-stage" aria-live="polite">
        <div className="results-heading">
          <div>
            <span className="kicker">Output</span>
            <h2>結果區</h2>
          </div>
          {copyNotice ? (
            <div className="copy-toast">
              <Check size={16} />
              {copyNotice}
            </div>
          ) : null}
        </div>

        {isGenerating ? (
          <section className="state-card loading-state">
            <Loader2 className="spin" size={32} />
            <h2>AI 正在整理行銷內容…</h2>
            <p>正在把商品賣點、發文角度與平台節奏整理成完整發文包。</p>
          </section>
        ) : (
          <ResultsPackage
            result={result ?? showcasePackage}
            isShowcase={!result}
            onCopied={showCopied}
          />
        )}
      </section>

      {isUpgradeOpen ? <UpgradeModal onClose={() => setIsUpgradeOpen(false)} /> : null}
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
