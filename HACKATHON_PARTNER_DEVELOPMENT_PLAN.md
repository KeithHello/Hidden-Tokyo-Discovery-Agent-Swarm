# Hidden Tokyo — Partner 驱动的 Hackathon 开发方案

> 适用活动：Agent Forge AI Hackathon Tokyo  
> 项目：Hidden Tokyo Discovery Agent Swarm  
> 文档目的：把当前确定性产品原型升级为一个可在线访问、使用真实互联网信息、具备代码级 Partner 集成并可由评委验证的 Hackathon 提交。  
> 本文只定义开发方案、边界和验收标准，不代表相应代码已经实现。

---

## 1. 执行摘要

### 1.1 最终产品承诺

Hidden Tokyo 不是一个泛化的“东京推荐聊天机器人”，而是一个会主动寻找、核验并组织东京本地短时效信息的 Agent Swarm：

> 用户给出当前位置、可用时间和此刻心情，多个 Scout 从东京本地公开页面中收集最新信号，交叉核验营业、活动和地点特色，再生成一条现在就能出发的隐藏东京步行路线。

### 1.2 Hackathon P0 目标

在公开 Web URL 上完成一条可审计的实时链路：

1. 用户选择区域、时间和心情。
2. Daytona 中的 Scout 访问至少 3 个真实、公开、允许访问的东京信息来源。
3. Qwen Cloud 将日语原始内容转换为结构化地点信息。
4. GMI Cloud 使用不同模型独立核验关键事实。
5. ai& 根据已验证事实和用户上下文生成最终路线与日语推荐理由。
6. Web UI 展示路线、来源、抓取时间、验证状态和脱敏后的 Partner Trace。
7. 任一实时组件失败时，系统进入明确标记的 degraded/cached 模式，不把缓存数据冒充为实时结果。

### 1.3 入口与原型定位

| 资产 | Hackathon 定位 |
|---|---|
| `production/` | 唯一允许承载后续生产实现的目录；公开 Web、API、Partner 集成和测试均在这里新建 |
| `prototype-web` | 冻结的 Web 设计与交互参考，不修改、不直接部署为生产入口、不作为生产运行时依赖 |
| `prototype-mobile` | 冻结的 Mobile 设计与交互参考，不修改、不直接接入生产后端 |
| `prototype.html` | Agent Swarm 技术可视化和全离线备份，不作为“真实实时集成”的证明 |

### 1.4 开发边界

后续实施必须遵守：

- 所有新增应用源码、Partner adapter、Scout、API、测试和部署配置只能创建在 `production/` 下。
- `prototype-web/`、`prototype-mobile/` 和根目录 `prototype.html` 按只读参考资产处理。
- Production 不得通过相对路径 import Prototype 源文件，避免原型和生产实现形成隐式耦合。
- 如需复用视觉资产，应先确认来源和授权，再复制到 Production 自己的资产目录；不得把 Prototype 目录当作 CDN 或运行时依赖。
- 如未来确实需要修改 Prototype 或抽取共享组件，必须作为独立任务取得明确授权。

---

## 2. 评审标准对应策略

| 评审项 | 当前优势 | 开发重点 | 可验证证据 |
|---|---|---|---|
| Theme Alignment | 产品完全围绕东京本地小店、喫茶、Zine、Live House、手作市场 | 使用真实东京来源、日语内容和时间敏感信息 | 来源 URL、日语原文、地点区域和文化标签 |
| Innovation | 多 Scout、跨来源验证、时间受限路线 | 把“搜索”升级成“主动收集 → 核验 → 行动路线” | 实时运行状态、验证链和路线排序理由 |
| Real-Life Problem Solving | 解决本地信息碎片化、语言门槛和活动时效性 | 明确目标用户、决策限制和失败成本 | 营业时间、活动截止、步行时间、来源可信度 |
| Sponsored Product Usage | 已有架构设计和 Qoder Repo Wiki 痕迹 | 建立真实 SDK/API 调用，而不是仅展示 logo | Provider 代码、模型/Job/Sandbox 状态、smoke test、运行 trace |

核心叙事必须保持一致：

- **问题**：东京本地信息散落在日语博客、活动页、店铺公告和海报中，更新快、难交叉核实。
- **Agent 价值**：Scout 主动寻找信号，模型负责理解，独立 verifier 负责核验，route planner 把信息变成可执行行动。
- **产品价值**：用户不需要阅读多个页面，也不需要理解 Agent 编排，只需要知道“现在去哪、为什么值得去、依据是什么”。

---

## 3. 范围与优先级

### 3.1 P0：必须完成

- 一个公开可访问的 Web URL。
- 一个真实区域，默认选择吉祥寺。
- 3–4 个可稳定访问的公开实时来源。
- 至少 3 类 Scout 成功完成采集。
- Daytona、Qwen Cloud、GMI Cloud、ai& 的真实调用。
- Qoder 使用证据和同步后的 Repo Wiki。
- 统一的结构化 `DiscoveryCandidate` 数据。
- 至少一条地点记录通过两个独立来源或一个来源加独立模型事实核验。
- 一条 2–3 站路线。
- UI 中可展开的来源链和 Partner Trace。
- 清晰的 live、degraded、cached、failed 状态。
- API key 只存在于服务端环境变量。

### 3.2 P1：高价值增强

- Nosana 处理活动海报、店铺图片或 PDF。
- 4 个 Scout 全部并行运行。
- 实时进度推送；P0 可使用短轮询，P1 再升级 SSE。
- Partner 健康检查页面。
- 请求耗时、token usage、ai& 推理指标等可观察数据。
- 已验证地点替换和路线重新排序。

### 3.3 P2：赛后能力

- Instagram、X/Twitter 等需要认证或存在较高 ToS 风险的平台。
- 全东京多区域自动扩展。
- 用户账户、收藏、历史、分享和持久化画像。
- 真实地图导航和精确 GPS 轨迹。
- 长期定时运行、告警和运营后台。
- Mercari 交易或循环经济扩展。

### 3.4 明确非目标

- 不以静态种子数据作为主演示。
- 不在浏览器端调用任何 Partner API。
- 不为了增加 logo 数量而加入无业务意义的 hello-world 调用。
- 不声称未成功运行的 Partner 已完成集成。
- 不在 Hackathon P0 中绕过社交平台认证或反爬限制。

---

## 4. Partner 职责分工

每个 Partner 必须解决不同的技术问题，避免多个模型做同一件事。

| Partner | 系统职责 | 输入 | 输出 | 评委检查点 |
|---|---|---|---|---|
| Daytona | 隔离运行 Scout 采集脚本；保存短期运行状态 | 来源 URL、Scout 类型、抓取规则 | 原始文本、元数据、时间戳、抓取状态 | SDK 依赖、sandbox ID、命令结果、状态日志 |
| Qwen Cloud | 理解日语和多模态内容，生成严格结构化候选地点 | 原始日语文本、图片或 OCR 文本 | 地点、营业、截止时间、标签、证据片段 | API 调用、模型配置、JSON Schema、request trace |
| GMI Cloud | 用不同模型对关键事实进行独立核验 | 原始来源 + Qwen 结构化结果 | verified/uncertain/contradicted、字段级理由 | GMI endpoint、不同模型、verification JSON |
| ai& | 使用已验证事实和用户位置/时间做最终路线决策 | 用户上下文 + verified candidates | 路线、顺序、日语解释、替换理由 | Japan-hosted API 调用、结构化输出、延迟指标 |
| Nosana | 承担可独立证明的 GPU 工作负载 | 海报、图片、PDF 或图片 embedding 任务 | OCR、视觉标签、重复图片 cluster | deployment/job definition、job ID、输出 artifact |
| Qoder | 支撑开发、文档、测试和代码知识同步 | 当前仓库和开发任务 | Repo Wiki、开发记录、审查和测试产物 | `.qoder/repowiki`、任务证据、相关 commit |

推荐将 Qwen Cloud、GMI Cloud、ai& 封装成统一的 OpenAI-compatible provider interface，但必须保留每次实际使用的 provider、base URL、模型、耗时和错误类型，不能在 trace 中把它们统一隐藏成一个泛化的 `llm`。

官方技术参考：

- Daytona TypeScript SDK：https://www.daytona.io/docs/en/typescript-sdk/
- Qwen Cloud API：https://docs.qwencloud.com/developer-guides/getting-started/first-api-call
- GMI Cloud API：https://docs.gmicloud.ai/inference-engine/api-reference/llm-api-reference
- ai& API：https://docs.aiand.com/ja/
- Nosana Deployment API：https://learn.nosana.com/api/create-deployments.html
- Qoder Repo Wiki：https://docs.qoder.com/ja/user-guide/repo-wiki

---

## 5. 目标系统架构

```mermaid
flowchart LR
    USER["用户<br/>区域 · 时间 · 心情 · Anchor"] --> WEB["Hidden Tokyo Web"]
    WEB --> API["Orchestrator API"]

    API --> D1["Daytona<br/>Coffee Scout"]
    API --> D2["Daytona<br/>Paper Scout"]
    API --> D3["Daytona<br/>Night Scout"]
    API --> D4["Daytona<br/>Market Scout"]

    D1 --> LIVE["东京公开实时来源"]
    D2 --> LIVE
    D3 --> LIVE
    D4 --> LIVE

    D1 --> QWEN["Qwen Cloud<br/>日语结构化提取"]
    D2 --> QWEN
    D3 --> QWEN
    D4 --> QWEN

    LIVE --> NOSANA["Nosana<br/>海报/PDF/图片处理"]
    NOSANA --> QWEN

    QWEN --> GMI["GMI Cloud<br/>独立事实核验"]
    GMI --> ROUTE["ai&<br/>路线决策与日语说明"]
    ROUTE --> API
    API --> WEB

    QODER["Qoder<br/>开发 · 测试 · Repo Wiki"] -.-> API
    QODER -.-> WEB
```

### 5.1 部署拓扑

建议的 Hackathon 拓扑：

- `production/src`：全新建立的公开 Web 前端；视觉和交互可参考 `prototype-web`，但不修改或依赖 Prototype。
- `production/worker`：Worker-compatible Orchestrator API，运行在支持服务端环境变量的公开环境；本地开发通过 `scripts/local-server.mjs` 提供同一套接口。
- Daytona：预先创建可复用的 Scout sandboxes，避免 demo 时才冷启动全部环境。
- Nosana：预先部署或预热 P1 图像任务；如果排队或启动不可控，不进入阻塞主链路。
- 浏览器只访问 Orchestrator，不直接访问任何 Partner API。

如果 Orchestrator 使用 Daytona 的公开 sandbox 承载，必须在演示前验证：

- 公共 URL 稳定；
- sandbox 不会在演示窗口自动停止；
- CORS 仅允许正式前端域名；
- `/health` 和 `/api/partner-health` 均可访问；
- 所有 Partner secret 都只存在于服务端环境。

### 5.2 Production 目标目录

实施后的生产结构如下。它将“应用、领域包、测试、基础设施、证据、文档”落在一个可直接构建和托管的 Worker-compatible 应用中：

```text
production/
  index.html                # Vite 入口
  src/                      # 评委公开入口和 UI
  worker/                   # API、Orchestrator、Scout 和 Partner adapters
    providers/              # Daytona/Qwen/GMI/ai&/Nosana adapters
  tests/
    orchestrator.test.mjs
    sites-worker.test.mjs
  scripts/                  # 本地服务、构建和 smoke test
  public/                   # 可选静态资产
  .openai/hosting.json      # Sites 项目状态
  artifacts/                # 脱敏 demo run 和验证证据
  docs/
    PARTNER_INTEGRATIONS.md
    RUNBOOK.md
```

当前实现保留了原方案中的领域边界，但采用单一可部署入口来减少 Hackathon 的部署复杂度。Prototype 目录不进入这棵依赖树。

---

## 6. Scout 与实时来源策略

### 6.1 Scout 定义

| Scout | P0 来源类型 | 负责发现 |
|---|---|---|
| Coffee Scout | 店铺官网、公开博客、RSS、公开公告页 | 喫茶店、独立咖啡馆、当日限定 |
| Paper Hunter | 独立书店/Zine 店博客、活动公告 | 新刊、少量入荷、展览 |
| Night Ear | Live House 官方日程、公开活动页 | 当晚演出、剩余席位、临时变更 |
| Market Eye | 市集官网、公共活动数据、主办方公告 | 手作市场、Pop-up、结束时间 |

### 6.2 来源准入标准

进入主演示的来源必须同时满足：

- 无登录即可访问；
- 页面内容与东京地点或活动直接相关；
- 页面有明确 URL 和更新时间或可记录抓取时间；
- 不需要绕过 CAPTCHA、登录墙或反爬机制；
- 允许在演示中展示简短证据片段和链接；
- 10 秒内可以完成抓取和解析，或有明确 timeout；
- 至少准备一个同类备用来源。

P0 不依赖 Instagram、X/Twitter 或 Google Maps 抓取。它们可以出现在赛后路线图，但不能成为主演示成功的前提。

### 6.3 实时与缓存规则

- Live：本次 run 中从来源成功获取。
- Cached：读取上一次成功数据，必须展示 `cached_at`。
- Degraded：部分来源或 Partner 失败，但仍能从剩余证据生成结果。
- Failed：证据不足，禁止生成看似可信的路线。

缓存是演示可靠性机制，不是伪装实时性的机制。UI 和 trace 都必须如实显示数据状态。

---

## 7. 数据契约

### 7.1 Discovery Candidate

```json
{
  "id": "place_kichijoji_001",
  "name": "地点名称",
  "category": "coffee",
  "area": "吉祥寺",
  "summary_ja": "为何值得现在前往",
  "opening_hours": "11:00–18:00",
  "expires_at": "2026-07-25T18:00:00+09:00",
  "price_band": "¥¥",
  "location": {
    "lat": 35.0,
    "lng": 139.0,
    "address": "公开来源中的地址"
  },
  "cultural_tags": ["喫茶店", "自主出版"],
  "sources": [],
  "verification": {},
  "data_status": "live"
}
```

### 7.2 Source Evidence

```json
{
  "source_id": "source_001",
  "scout": "paper_hunter",
  "url": "https://example.jp/article",
  "publisher": "来源名称",
  "retrieved_at": "2026-07-25T14:30:12+09:00",
  "published_at": "2026-07-25T09:00:00+09:00",
  "evidence_excerpt": "支持营业时间或活动事实的短片段",
  "content_hash": "sha256:...",
  "data_status": "live"
}
```

### 7.3 Verification

```json
{
  "status": "verified",
  "confidence": 0.86,
  "field_checks": {
    "name": "verified",
    "opening_hours": "verified",
    "expires_at": "uncertain"
  },
  "conflicts": [],
  "verifier": {
    "partner": "GMI Cloud",
    "model": "configured-verifier-model"
  }
}
```

### 7.4 Partner Trace

```json
{
  "run_id": "scan_20260725_143012",
  "stage": "completed",
  "started_at": "2026-07-25T14:30:12+09:00",
  "completed_at": "2026-07-25T14:30:21+09:00",
  "steps": [
    {
      "partner": "Daytona",
      "purpose": "paper_hunter_collection",
      "status": "completed",
      "duration_ms": 2100,
      "public_reference": "sandbox_...masked"
    },
    {
      "partner": "Qwen Cloud",
      "purpose": "japanese_extraction",
      "status": "completed",
      "duration_ms": 1600
    },
    {
      "partner": "GMI Cloud",
      "purpose": "fact_verification",
      "status": "completed",
      "duration_ms": 1400
    },
    {
      "partner": "ai&",
      "purpose": "route_planning",
      "status": "completed",
      "duration_ms": 900
    }
  ]
}
```

Trace 中禁止出现 API key、完整鉴权 header、用户精确位置或可重放的私密 URL。

---

## 8. API 与运行状态

### 8.1 P0 API

| Method | Endpoint | 目的 |
|---|---|---|
| `POST` | `/api/discover` | 创建一次实时发现任务，返回 `run_id` |
| `GET` | `/api/runs/:run_id` | 返回任务阶段、Scout 状态、候选地点、路线和 trace |
| `GET` | `/api/health` | 应用级健康检查 |
| `GET` | `/api/partner-health` | 返回 Partner 是否已配置及最近一次成功时间，不返回 secret |

### 8.2 Discover 请求

```json
{
  "area": "kichijoji",
  "duration_minutes": 90,
  "mood": "quiet",
  "anchor_place_id": null
}
```

### 8.3 Run 状态机

```mermaid
stateDiagram-v2
    [*] --> queued
    queued --> collecting
    collecting --> extracting
    extracting --> verifying
    verifying --> planning
    planning --> completed

    collecting --> degraded: 部分来源失败
    extracting --> degraded: 部分解析失败
    verifying --> degraded: 核验不足
    degraded --> planning: 证据仍达到最低阈值
    degraded --> failed: 证据不足

    collecting --> failed: 所有来源失败且无合格缓存
    extracting --> failed: 无结构化候选
    planning --> failed: 无可执行路线
```

P0 使用 0.8–1 秒短轮询即可。SSE 属于 P1，避免为了“实时感”增加不必要的部署风险。

---

## 9. Partner 实现与验收计划

### 9.1 Daytona

开发任务：

- 配置服务端 `DAYTONA_API_KEY`。
- 预创建 Scout sandbox 或可快速复制的 snapshot。
- 每个 Scout 接受来源 allowlist 和运行参数。
- 设置独立 timeout、最大输出和网络限制。
- 将 stdout 转换为统一 `RawSignal`。
- 记录 sandbox ID、启动/结束时间和 exit code。

验收标准：

- 至少 3 个 Scout 在 Daytona 中真实执行。
- 任一 Scout 失败不会终止其它 Scout。
- 评委可以从 trace 找到对应的脱敏 sandbox reference。
- 失败、timeout 和空结果可以被区分。

### 9.2 Qwen Cloud

开发任务：

- 配置 `DASHSCOPE_API_KEY` 和可替换模型名。
- 仅接收 Daytona 返回的公共内容，不发送用户私密位置。
- 使用 strict JSON Schema 或严格 JSON mode。
- 提取名称、类别、营业、截止时间、地址、文化标签和证据片段。
- 对解析错误只重试一次，随后进入 degraded。

验收标准：

- 对至少 3 个日语来源返回可验证 JSON。
- 结构化结果可被 schema validator 接受。
- 每个关键事实都有对应的来源片段。
- 模型名不硬编码到展示层。

### 9.3 GMI Cloud

开发任务：

- 配置服务端 `GMI_API_KEY`。
- 选择与 Qwen 不同的 verifier model。
- 输入原始证据与 Qwen 结果，不让 verifier 重新自由生成地点。
- 返回字段级 `verified/uncertain/contradicted`。
- 定义最低路线准入阈值。

建议准入规则：

- 名称和地点必须 verified；
- 营业时间若 uncertain，可展示但必须标注；
- 出现 contradicted 的时效信息时，不把该地点加入默认路线；
- 两个独立来源命中同一实体时提高 confidence。

验收标准：

- 至少产生一个字段级 verification 结果。
- 演示中能看到一个 verified 项和一个 uncertain/冲突处理案例。
- verifier 失败时不能把 Qwen 结果自动标成 verified。

### 9.4 ai&

开发任务：

- 配置服务端 `AIAND_API_KEY`。
- 输入仅包括用户决策所需上下文和已验证候选。
- 输出 2–3 站路线、顺序、总时长估算、日语理由和替换说明。
- 启用结构化输出。
- 在非流式请求中记录安全可展示的延迟/成本指标。

验收标准：

- 路线只使用满足验证阈值的地点。
- Anchor 存在时不可被模型移除。
- 路线超过用户时间预算时必须重排或减少站点。
- 输出可以直接驱动 Web 现有三阶段流程。

### 9.5 Nosana

P1 推荐任务二选一，不同时做：

1. **活动海报解析**：容器运行 OCR/vision pipeline，输出活动名、日期、地点和文本框。
2. **重复图片聚类**：为来源图片生成 embedding，识别多个页面是否在传播同一活动。

验收标准：

- 有真实 deployment/job definition。
- 有一个可在提交材料中展示的 job ID。
- 输出被后续 Qwen 或 GMI 阶段消费。
- Nosana 失败不阻塞纯文本主链路。

### 9.6 Qoder

开发任务：

- 在完成主要代码后同步 Repo Wiki。
- 保存 Qoder 用于架构、后端、QA 或审查的任务证据。
- 确保 `.qoder/repowiki` 与最终代码一致。
- README 中说明 Qoder 属于开发时 Partner，不伪装成运行时 API。

验收标准：

- Repo Wiki 能解释最终 provider、数据流和 API。
- GitHub 中可以看到 Qoder 产物及相关提交。
- 演示问答能够说明 Qoder 对质量和速度的具体贡献。

---

## 10. 工作流与时间盒

### 10.1 适用于 3–5 人团队的 5.5 小时计划

| 时间 | 主线 | 并行任务 | 退出标准 |
|---|---|---|---|
| 0:00–0:30 | 冻结范围、获取 key、选定来源 | Qoder 同步现有架构；准备 `.env.example` 清单 | 所有 P0 key 可用，3 个来源通过准入检查 |
| 0:30–1:15 | 在 Production 中建立 Orchestrator 契约与 partner health | Production Web 定义 run/trace 展示状态 | `/health`、数据 schema、run state 达成一致 |
| 1:15–2:15 | Daytona Scout 和真实抓取 | Qwen prompt/schema；准备备用来源 | 3 个 Scout 返回真实 RawSignal |
| 2:15–3:15 | Qwen 提取 + GMI 核验 | Production Web 接入 mock API contract；Qoder 生成测试建议 | 至少 2 个候选通过字段级核验 |
| 3:15–4:00 | ai& 路线生成 | Partner Trace UI；Nosana P1 独立试验 | 真实候选生成 2–3 站路线 |
| 4:00–4:45 | 前后端连接和公开部署 | README/Integration Matrix | 公开 URL 完成一次 end-to-end live run |
| 4:45–5:15 | 故障演练、缓存和安全检查 | 录制备用视频 | live、degraded、failed 三条路径均符合预期 |
| 5:15–5:30 | 最终提交和 3 分钟彩排 | 更新 Qoder Repo Wiki | 提交物完成，禁止继续扩大功能范围 |

### 10.2 人员分工

| Workstream | 主要责任 |
|---|---|
| Backend/Orchestrator | API、run state、缓存、Partner Trace、部署 |
| Scout/Daytona | 来源选择、采集脚本、sandbox 生命周期 |
| Model Pipeline | Qwen、GMI、ai& schema、prompt、阈值和错误处理 |
| Production Web/Product | 在 `production/src` 中实现接口、来源链、路线和状态展示 |
| QA/Docs/Demo | smoke test、安全、README、Qoder、视频和现场讲解 |

1–2 人团队的缩减顺序：

1. 只保留 2–3 个 Scout。
2. Nosana 移出主演示。
3. 使用短轮询，不做 SSE。
4. Mobile 不接后端。
5. 保留 Daytona + Qwen + GMI + ai& 的一条完整链路。

---

## 11. 测试计划

### 11.1 Partner Smoke Test

每个 Partner 至少需要一个服务端 smoke test：

- 环境变量是否存在；
- 鉴权是否成功；
- 模型或 sandbox/deployment 是否可访问；
- 5–10 秒内是否返回预期最小结果；
- 错误是否被归类，而不是吞掉；
- 输出是否包含可记录的 provider metadata。

推荐提供统一的 `partner-smoke` 脚本，输出：

```text
Daytona      configured / reachable / last success
Qwen Cloud   configured / reachable / model
GMI Cloud    configured / reachable / verifier model
ai&          configured / reachable / route model
Nosana       configured / deployment status
Qoder        Repo Wiki synchronized at commit
```

### 11.2 End-to-End 场景

| 场景 | 预期 |
|---|---|
| 所有 P0 Partner 成功 | live 路线和完整 trace |
| 一个 Scout timeout | 其余 Scout 继续，run 标记 degraded |
| Qwen 返回非法 JSON | 单次重试；失败来源不进入核验 |
| GMI 发现事实冲突 | 地点标注 contradicted，不进入默认路线 |
| ai& timeout | 返回已验证候选，但不伪造最终路线 |
| 所有实时来源失败，有缓存 | 显示 cached/degraded 和缓存时间 |
| 所有实时来源失败，无缓存 | failed 状态和可理解错误 |
| 浏览器检查 bundle | 不含任何 Partner API key |

### 11.3 提交前安全检查

- `.env`、token、private URL 不进入 Git。
- `.env.example` 只有变量名。
- 所有 Partner 调用都在服务端。
- CORS 只允许正式前端来源。
- 日志对 API key、Authorization、用户精确位置脱敏。
- Partner Trace 只公开运行证明，不公开可重放凭据。
- GitHub secret scanning 无告警。

---

## 12. 风险与降级

| 风险 | 影响 | 预防 | Demo 降级 |
|---|---|---|---|
| 社交平台登录/反爬 | Scout 无法访问 | P0 只用公开网页、RSS、官方活动页 | 切备用公开来源 |
| Daytona 冷启动 | Demo 等待过长 | 预创建、预热 sandbox | 显示 cached 结果和上次成功 trace |
| 模型输出不稳定 | JSON 无法解析 | strict schema、低温度、一次重试 | 移除该候选 |
| GMI 与 Qwen 结论冲突 | 无法推荐 | 字段级冲突规则 | 标记 contradicted，不进路线 |
| ai& 不可用 | 无最终路线 | health check、控制输入规模 | 展示 verified candidates，不伪造排序 |
| Nosana 排队 | 图像任务阻塞 | P1 异步、预部署 | 跳过图像增强，继续文本链路 |
| Wi-Fi 故障 | live demo 失败 | 公开部署、录屏、离线原型 | 展示明确标记的离线备份 |
| API key 泄露 | 安全与资格风险 | 服务端环境、提交前扫描 | 立即轮换 key，删除受影响历史 |
| 来源内容变化 | Demo 结果不可控 | 准备多个来源、宽容 schema | 使用最近一次缓存并展示时间 |

---

## 13. 评委可验证性

提交仓库必须让评委在 2–3 分钟内确认：

1. Partner 不是只出现在 logo 中。
2. 每个 Provider 有清晰、独立的业务职责。
3. API key 没有出现在前端。
4. 至少存在一条真实 live run。
5. UI 显示来源 URL、时间和核验状态。
6. 失败和缓存状态没有被伪装成 live。

建议提交文档：

- `README.md`：Judge Quick Start、公开 URL、30 秒项目说明。
- `production/docs/PARTNER_INTEGRATIONS.md`：Partner → 文件 → endpoint → demo 证据矩阵。
- `production/.env.example`：全部所需环境变量名称。
- `production/artifacts/demo-run.example.json`：脱敏后的完整运行结果。
- `DEMO_SCRIPT.md`：3 分钟现场版本。
- `VIDEO_SCRIPT.md`：2 分钟上传版本。

推荐的 Integration Matrix：

| Partner | Runtime/Build-time | Repository Evidence | Demo Evidence |
|---|---|---|---|
| Daytona | Runtime | provider + Scout runner | sandbox 状态和 trace |
| Qwen Cloud | Runtime | extractor + schema | 日语原文到 JSON |
| GMI Cloud | Runtime | verifier | 字段级核验 |
| ai& | Runtime | route planner | 最终路线和 latency |
| Nosana | Runtime/P1 | deployment definition | job ID 和海报结果 |
| Qoder | Build-time | `.qoder/repowiki` | 开发证据和最终 Wiki |

---

## 14. Demo 与提交方案

### 14.1 3 分钟现场 Demo

| 时间 | 内容 | 屏幕 |
|---|---|---|
| 0:00–0:20 | 东京本地信息碎片化问题 | 一句话问题 + Web 首页 |
| 0:20–0:40 | 选择吉祥寺、90 分钟、安静探索 | 路线设定 |
| 0:40–1:20 | 启动 live scan | Daytona Scout 状态、来源 URL、时间戳 |
| 1:20–1:50 | 展示 Qwen 提取和 GMI 核验 | 来源抽屉、verified/uncertain |
| 1:50–2:20 | 展示 ai& 生成的三站路线 | 地图、营业和排序理由 |
| 2:20–2:45 | 展开 Partner Trace | Daytona/Qwen/GMI/ai&，Nosana 如已完成 |
| 2:45–3:00 | 总结 | “From scattered signals to a trusted walk.” |

### 14.2 2 分钟提交视频

- 0:00–0:12：问题和产品承诺。
- 0:12–0:30：输入探索条件。
- 0:30–1:05：Scout 实时采集和来源。
- 1:05–1:28：核验与可信依据。
- 1:28–1:47：路线结果。
- 1:47–1:58：Partner Trace 和 closing line。

视频只展示一个成功主流程，不在 Web、Mobile 和离线控制台之间反复切换。

---

## 15. Definition of Done

### Product

- [ ] Production Web 中用户能从条件设定走到路线结果。
- [ ] 路线只包含达到验证阈值的地点。
- [ ] Anchor 不会被模型移除。
- [ ] 来源、抓取时间、营业和不确定性可检查。
- [ ] `prototype-web`、`prototype-mobile` 和 `prototype.html` 没有因生产实施而被修改。

### Live Agent

- [ ] 至少 3 个公开东京来源在 demo run 中实时访问。
- [ ] 至少 3 个 Scout 成功返回结果。
- [ ] run state 和每个 Scout 状态真实反映后端执行。
- [ ] live、cached、degraded、failed 可以区分。

### Partner

- [ ] Daytona 有真实 sandbox 执行。
- [ ] Qwen Cloud 有真实日语结构化提取。
- [ ] GMI Cloud 有独立模型核验。
- [ ] ai& 有真实路线生成。
- [ ] Qoder Repo Wiki 与最终 commit 同步。
- [ ] Nosana 只有在真实 job 输出被消费时才声明完成。

### Deployment and Security

- [ ] 公开 Web URL 在无登录浏览器中可访问。
- [ ] 正式 URL 完成至少 3 次 end-to-end dry run。
- [ ] 前端 bundle 和 Git 历史不包含 secret。
- [ ] README、Integration Matrix、运行证据齐全。
- [ ] 离线原型和备用录像可用。

### Submission

- [ ] GitHub Public 且包含最新实现。
- [ ] PDF 小于 10 MB。
- [ ] 上传视频短于 2 分钟且小于 10 MB。
- [ ] 现场 3 分钟讲稿完成并至少彩排 3 次。

---

## 16. Go / No-Go Gate

开发过程中按以下 Gate 决策，禁止在核心链路不稳定时继续扩展功能：

| Gate | Go 条件 | No-Go 处理 |
|---|---|---|
| G1：Credentials | Daytona/Qwen/GMI/ai& 均能完成最小调用 | 无 key 的 Partner 移出 P0，调整叙事 |
| G2：Live Source | 3 个来源能在 10 秒内返回 | 替换来源，不写复杂反爬 |
| G3：Structured Data | Qwen 输出通过 schema | 缩小 schema 和 prompt |
| G4：Verification | GMI 返回字段级判定 | 先完成二元 verified/uncertain |
| G5：Route | ai& 输出满足时间和 Anchor 约束 | 使用确定性约束后再让模型解释 |
| G6：Public URL | 正式环境可完成 live run | 冻结功能，优先修部署 |
| G7：Submission | 证据、README、视频、PDF 齐全 | 停止 P1/P2，完成交付 |

最终成功标准不是“集成了最多 logo”，而是评委能从一个真实东京来源开始，沿着代码、运行状态和 UI，一直追踪到一条可信、可执行的路线。
