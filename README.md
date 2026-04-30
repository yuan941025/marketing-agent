# Origin AI Marketing Agent

Marketing Agent 是 Origin AI 為 AgentSpace 準備的行銷部門代理。它把活動定位、內容規劃、發布排程與銷售交接整理成一致的展示資料，讓公司控制台可以直接讀取並呈現第一個可展示部門成果。

## 可以完成的行銷工作

- 建立 AgentSpace 的活動摘要、目標受眾、產品定位與主訊息。
- 規劃 Facebook、Instagram、Email 等通路內容。
- 產生可執行的發布排程與後續行動。
- 整理銷售交接資訊，包含潛在客戶訊號、建議跟進方式與相關內容資產。
- 輸出穩定 JSON，供 `company-console-ui-v1` 後續串接展示。

## Demo 執行方式

```bash
npm install
npm run build
npm run demo
```

`npm run demo` 會建置專案並覆蓋產生最新展示輸出：

```text
dist/output/marketing-agent-demo.json
```

執行結束時，console 會顯示行銷部狀態、輸出檔案路徑、campaign summary、next actions 與 handoff summary。

## 輸出檔案

展示輸出固定寫入：

```text
dist/output/marketing-agent-demo.json
```

這份 JSON 以中文內容描述 AgentSpace 的行銷活動成果，包含活動摘要、內容計畫、通路計畫、排程、下一步行動與銷售交接摘要。

## UI 串接資料格式

主要資料格式由 `src/agent/uiOutput.ts` 定義，核心欄位如下：

- `department`: 固定為 `Marketing`
- `productName`: 固定為 `AgentSpace`
- `brand`: 固定為 `Origin AI`
- `status`: 行銷部展示狀態，封版輸出為 `ready`
- `campaignSummary`: 活動標題、摘要、目標受眾、定位與主訊息
- `contentPlan`: 可呈現的內容規劃清單
- `channelPlan`: 各通路的目的、內容重點與準備狀態
- `schedule`: 發布與交接排程
- `nextActions`: 展示後可接續執行的行動
- `handoff`: 交給銷售團隊的摘要、線索訊號、建議動作與內容資產
- `generatedAt`: 本次輸出產生時間

UI 可直接讀取 `dist/output/marketing-agent-demo.json`，或依照 `MarketingAgentDemoOutput` 型別串接相同資料結構。
