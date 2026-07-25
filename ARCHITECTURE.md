# 隐藏的东京侦察网络——架构与开发计划

> 伴随 `DEVELOPMENT_PLAN.md`（黑客松运营计划）的技术文档。本文档是基于当前 `prototype.html` 实现的**工程参考**：系统架构、数据流、流程图、技术栈映射、分阶段规划和技术风险。代码级别的具体实现有意超出本文档范围——重点在架构与流程。

- **范围**：已构建的前端原型 + 迈向真实后端连接产品的路线图。
- **硬约束**（保持不变）：单文件、零依赖、离线可用、日语界面。
- **本文档的数据源**：`prototype.html` 当前的实现。

---

## 1. 系统架构

### 1.1 指导原则

原型刻意设计成**单一、自包含的 `prototype.html`**——没有构建步骤、没有外部请求、没有运行时依赖。它必须能从本地打开、在网络不可靠的会场运行。以下每个架构选择都服务于这个约束，加上贯穿整个文件的一个设计理念：**一份归一化的数据数组、三个独立的渲染器**。侦察数据只定义一次；Feed、地图和时间轴三个视图分别是对同一份数据的纯函数，所以增加、删除或重新样式化一个视图时不需要触碰数据层或其它视图。

### 1.2 分层结构

```mermaid
graph TD
    subgraph DATA["数据层——唯一真实来源"]
        SC["SCOUTS[]<br/>key · name · color"]
        DS["discoveries[]<br/>scout · name · sub · map{x,y} · found · expire · deadline"]
        CN["counts[] · VERIFIED"]
    end

    subgraph RENDER["渲染层——数据的纯函数"]
        BM["buildMap() → #mapPins"]
        BT["buildTimeline() → #tlScale + #tlLanes"]
        FS["Feed（HTML中直接编写的静态DOM）"]
    end

    subgraph VIEW["展示层——3个可交换的面板 + 共享UI"]
        PF["panel-feed"]
        PM["panel-map"]
        PT["panel-timeline"]
        SH["共享：侦察卡 · 头部/实时徽章 · 交叉验证面板"]
    end

    subgraph STATE["交互与状态层"]
        SM["deploy 状态机<br/>step 0→5"]
        FL["activeFilter（跨视图筛选）"]
        VW["showView()（标签路由）"]
        TR["timers[] · rafs[]（生命周期清理）"]
    end

    SC --> BM & BT & FS
    DS --> BM & BT & FS
    CN --> SM
    BM --> PM
    BT --> PT
    FS --> PF
    SM --> PF & PM & PT & SH
    FL --> PF & PM & PT & SH
    VW --> PF & PM & PT
```

自上而下读：数据定义一切，渲染器在加载时将数据转换为 DOM 一次，三个面板将其呈现，交互层通过切换 CSS 类驱动揭示／筛选／路由——从不重新获取或重新渲染。

### 1.3 数据模型（归一化记录）

三个视图消费相同的数据形态。后端工作（第 2 阶段）只需要输出这个约定；前端不改。

```jsonc
// discoveries[] — 一条记录 = 一个侦察发现的东西
{
  "scout":   0,                    // SCOUTS[] 中的索引（0=CS,1=PH,2=ME,3=NE）
  "name":    "Blue Cat Coffee",    // 解析后的地点名称（Qwen从JP文本提取）
  "sub":     "喫茶店",              // 在标签下方显示的简短分类
  "map":     { "x": 63, "y": 33 }, // 风格化地图上的 0–100 相对坐标（非纬经度）
  "found":   "06:12",              // 发现时间（HH:MM） → 时间轴标记位置
  "expire":  "24:00",              // 消失最后期限（HH:MM） → 时间轴条形结束
  "deadline":"今夜まで"             // 人类可读的紧急度标签
}

// SCOUTS[] — 代理元数据 / 主题
{ "key": "CS", "name": "コーヒースカウト", "color": "#B26B12" }

// counts[] — 每个侦察的数量（帖子／文章／摊位／提及），驱动计数动画
// VERIFIED — 在第 4 步获得交叉验证光环的那条记录的索引
```

两个精心的选择对后续阶段很重要。坐标是**相对的（0–100），而非地理位置**，这样保持地图离线化并让引脚通过 CSS 百分比定位。紧急度通过 **`found`→`expire` 对**表达，这是时间轴成为产品差异化要素的原因——它将"剩余时间"渲染为收缩的条形，这是地图无法显示的东西。

### 1.4 状态管理

没有框架也没有 store；状态存在于少数几个模块作用域变量中，通过 CSS 类投影到 DOM 上。这对单文件零依赖的制品是有意为之的。

| 状态 | 保存在 | 投影到 DOM 为 |
|------|---------|---------|
| 部署进度 | `step`（0→5） | 卡片上的 `.active/.crawling/.monitoring`，feed/pin/lane 上的 `.visible`，已验证项上的 `.confirmed` |
| 活跃筛选 | `activeFilter`（int 或 null） | 卡片上的 `.selected`，非匹配 `[data-scout]` 项上的 `.dim` |
| 当前视图 | （隐含，来自标签点击） | 一个面板上的 `.show`，一个标签上的 `.active` |
| 定时器／动画帧 | `timers[]`、`rafs[]` | —（仅生命周期；在重置时清除） |

绑定的关键是**命名／属性约定**：每个视图中的每个侦察元素共享一个索引（`feedN` / `pinN` / `tlN`），每个可筛选元素都带有 `data-scout="CS|PH|ME|NE"` 属性。这个约定是让一个 `step` 同时驱动三个视图、让一个 `filterScout()` 跨视图 dim 的原因。这是扩展文件时最重要的要保留的东西。

---

## 2. 开发／运行流程

### 2.1 初始化（页面加载）

```mermaid
flowchart LR
    A["加载 prototype.html"] --> B["解析静态DOM<br/>（头部、侦察卡、feed项、交叉验证、空地图/时间轴面板）"]
    B --> C["buildMap()：从 discoveries[] 渲染引脚到 #mapPins"]
    B --> D["buildTimeline()：从 discoveries[] 通过 tToX() 渲染轴刻度 + 4条车道"]
    C --> E["空闲／待机<br/>徽章=待機中，所有视图无实时状态"]
    D --> E
```

Feed 项直接在 HTML 中编写（其文案是丰富的散文），而地图引脚和时间轴车道则是**从 `discoveries[]` 生成**的——证明视图是数据上的渲染器的具体证据。

### 2.2 部署序列——状态机

`deploy()` 将应用翻转为实时模式并移交给 `next()`，一个自我调度的状态机。每个侦察的发现在**所有三个视图中同时**揭示（`feedN` + `pinN` + `tlN`），所以在运行中切换标签会从不同角度显示相同的进度。

```mermaid
stateDiagram-v2
    [*] --> 待机
    待机 --> 实时: deploy() — 徽章开启，map.live 开启
    实时 --> 步骤0: next()

    步骤0: step 0 — Coffee Scout
    步骤1: step 1 — Paper Hunter
    步骤2: step 2 — Market Eye
    步骤3: step 3 — Night Ear
    交叉验证: step 4 — 交叉验证
    监视: step 5 — 稳定

    步骤0 --> 步骤1: +1250ms
    步骤1 --> 步骤2: +1250ms
    步骤2 --> 步骤3: +1250ms
    步骤3 --> 交叉验证: +1250ms
    交叉验证 --> 监视: +1000ms
    监视 --> [*]

    note right of 步骤0
        卡片 → .active .crawling，状态"收集中"
        揭示 feedN / pinN / tlN（.visible）
        animateCount(cntN → counts[N])
    end note
    note right of 交叉验证
        揭示 feed4
        pinVERIFIED / tlVERIFIED → .confirmed（光环）
        统计 → 情報源:4 · 投稿:37 · 検証済:1
    end note
    note right of 监视
        揭示交叉验证面板
        所有卡片 .crawling → .monitoring，状态"监视中"
    end note
```

### 2.3 跨视图联动（筛选）与视图路由

```mermaid
flowchart TD
    subgraph Filter["filterScout(i) / clearFilter()"]
        F1["点击侦察卡 i"] --> F2{"activeFilter == i ?"}
        F2 -->|是| F3["clearFilter()：删除 .selected + 所有 .dim"]
        F2 -->|否| F4["在卡片 i 上设置 .selected"]
        F4 --> F5["对每个 [data-scout]（非卡片）：<br/>当 key != SCOUTS[i].key 时切换 .dim"]
        F5 --> F6["Feed + Map + Timeline 全部缩小到侦察 i"]
    end

    subgraph 路由["showView(v)"]
        V1["点击标签 v"] --> V2["panel-{feed,map,timeline}：切换 .show == v"]
        V2 --> V3["tab-*：切换 .active == v"]
    end
```

筛选和路由是正交的：筛选同时跨每个视图 dim 内容，而路由只改变哪个面板可见。因为两者都纯粹在同一 DOM 上通过类操作，它们自由组合（如筛选到 Paper Hunter，然后在地图和时间轴之间翻转）。

### 2.4 重置

`reset()` 是排演安全网和防止连点击的保卫者：它取消所有待挂的 `setTimeout`/`requestAnimationFrame`，返回 `step` 为 0，清除任何活跃筛选，移除所有实时类（`.active/.crawling/.monitoring/.visible/.confirmed/.selected/.dim`），所以演示返回干净的待机状态，无论它在哪里被打断。

---

## 3. 技术栈映射

### 3.1 前端（今天实现的）

| 关切点 | `prototype.html` 中的实现 |
|--------|-----|
| 主题化 | CSS 自定义属性：全局令牌（`--paper`、`--ink`、`--line`、`--shadow`、`--verify`）+ 每个侦察的强调色（`--cs/--ph/--me/--ne`）。每个卡片／引脚／车道注入自己的 `--accent`（内联样式或 `style.setProperty`），所以一套规则为四个代理设主题。 |
| 布局 | 4 列侦察行的 CSS Grid，头部／控制／feed 行的 Flexbox；在 `@media (max-width: 640px)` 处响应式折叠。 |
| 深度／氛围 | 分层 `radial-gradient` 环境wash（`body::before`）+ 内联 SVG 分形噪声数据 URI 粒质（`body::after`，`mix-blend-mode: multiply`）；通过 `--shadow` 的 `box-shadow` 高度。 |
| 地图渲染 | 内联 `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">` 绘制风格化的吉祥寺基地（公园路径、池塘椭圆、通过旋转矩形的车站菱形、JP 文本标签）。引脚是在 SVG 上分层的绝对定位 **HTML** 元素，由 `discoveries[].map` 中的百分比定位。 |
| 时间轴渲染 | `tToX("HH:MM")` 将时间映射到 06:00–24:00（18h）轴作为 x%；寿命条由 `left`/`width` % 定位，通过 CSS `transform: scaleX()` 动画。标签碰撞通过夹取处理（当 `x < 12` 时名称左对齐；期限标签在短条的右侧锚定，在超过 60% 的条的左侧）。 |
| 计数动画 | `animateCount()` 使用 `requestAnimationFrame` 和ease-out-cubic曲线（`1 - (1-p)^3`），约 900ms。 |
| 运动 | CSS `@keyframes`（`pulse`、`scan`、`halo`、`sweep`、`panelIn`）+ `cubic-bezier` 过渡；所有揭示状态是类驱动的。`@media (prefers-reduced-motion: reduce)` 禁用动画。 |
| 逻辑／序列化 | Vanilla ES5 风格 JS：`setTimeout` 状态机，`requestAnimationFrame` 计数器，`classList` 切换。无框架，无打包器。 |

### 3.2 后端与伙伴栈（目标——第 2 阶段）

前端已经假设其输入是归一化的 `discoveries[]` 约定，所以后端集成就是"产生那个 JSON"，仅此而已。伙伴职责来自 `DEVELOPMENT_PLAN.md`：Daytona 为每个侦察运行一个沙箱爬虫，Qwen Cloud 执行从原始 JP 文本填充 `name`/`expire`/`deadline`/sentiment 的日语 NLP，GMI Cloud 在模型间路由，ai& 为实时 feed 提供日本本地低延迟推理，Nosana 可选地做更重的图像／OCR 工作，Qoder 加速构建本身。交叉验证定义为按解析实体分组记录并计算不同来源的数量以产生置信分数——`VERIFIED` 光环是那条规则的 UI。

---

## 4. 分阶段开发计划

### 第 0 阶段——演示核心（已完成，当前原型）

- **目标**：一个自包含的、离线的、日语界面的原型，讲述整个故事，是如果演示日所有网络都失败时保证的回退。
- **范围内**：三个视图（Feed/Map/Timeline）在一个数据数组上；deploy/reset 状态机；跨视图侦察筛选；交叉验证光环 + 来源面板；响应式 + 减少动作。
- **退出标准**：匹配 `DEMO_SCRIPT.md` 的节拍；四个侦察 + 一个三源验证的地点；所有六个伙伴在页脚命名；从 `file://` 无网络运行。

### 第 1 阶段——前端增强（仍离线可用，无后端）

- **目标**：深化交互性和数据丰富性而不破坏单文件／离线保证。
- **范围内**：将种子数据外部化为预构建的 JSON 有效载荷（内联 `<script type="application/json">` 保持 `file://` 安全，或仅在通过 http 服务时 `fetch()`）；数据长度驱动的揭示循环（这样添加 discoveries 不需要代码变化）；点击引脚／feed 项上的详细抽屉，显示来源链和源片段；实时紧急度倒计时 + 时间轴上的"现在"线；联动笔刷（悬停引脚 ↔ 高亮其 feed 项）；置信度仪表和源贡献图；ARIA 角色 + 键盘导航。
- **退出标准**：所有新视图／交互仍从离线打开；添加／删除发现仅需编辑数据。

### 第 2 阶段——后端集成

- **目标**：用真实侦察输出替换种子 JSON，同时保留演示可靠性。
- **范围内**：Daytona 沙箱运行四个爬虫并输出 `discoveries[]` 约定；Qwen/GMI/ai&/Nosana 管道在编排器 API 后面；缓存／预构建层带**任何实时失败时静默回退到缓存 JSON**；定时重新检查（"侦察在 18:00 重新检查"行为）；可选的真实地图通过**预烘焙静态瓦片**（从不实时瓦片服务器，保护离线）。
- **退出标准**：实时模式和缓存模式视觉相同；被杀死的 API 无用户可见错误地静默降级到缓存。

### 第 3 阶段——产品化（超出黑客松范围）

多个社区、地图引脚聚类／密度聚合、持久化和个性化，以及 Mercari 购买流。根据 `DEVELOPMENT_PLAN.md` 非目标明确超出黑客松 P0/P1。

---

## 5. 风险评估与缓解

| # | 风险（技术） | 影响 | 缓解 |
|---|------|------|------|
| 1 | 会场 Wi-Fi 失败／网络被阻止 | 演示无法运行 | 第 0 阶段是零依赖单文件，从 `file://` 运行；它是站稳的回退。 |
| 2 | 数据外部化（第 1 阶段 `fetch`）因 CORS 破坏 `file://` | 离线演示回退 | 默认为**内联**预构建 JSON（`<script type="application/json">`）；仅在通过 http 服务时使用 `fetch()`。 |
| 3 | 实时爬虫速率限制／ToS／不稳定 | 实时模式在演示中途失败 | 预爬虫静态 JSON + **静默**缓存回退；保持"伪实时"边界诚实（动画真实，数据缓存）。 |
| 4 | 日语 NLP 误解名称／紧急度 | 错误或误导发现 | 置信评分 + 交叉验证阈值；总是在 UI 中表示可人类审查的来源链。 |
| 5 | 交叉验证假阳性（同名，不同地点） | 假"三源验证"信任 | 合并前多信号实体解析；总是显示来源链，人类可以检查。 |
| 6 | 地图为非地理（相对坐标） | 看起来不精确 vs 真实地图 | 为离线 + 叙述的接纳权衡；如需真实地图，用预烘焙静态瓦片（第 2 阶段），不用实时服务器。 |
| 7 | 时间轴标签溢出／碰撞 | 边缘处难以阅读或有更多项 | 夹取逻辑已实现；对许多项添加车道打包／悬停工具提示（第 1 阶段）。 |
| 8 | 地图引脚在规模处的密度 | 超越一个区域时地图混乱 | 引入聚类／聚合（第 3 阶段）。 |
| 9 | 演示时序／双击不同步 | 重叠动画，计数错误 | `reset()` 取消所有 `timers[]`/`rafs[]`；部署按钮在运行时禁用（已实现）。 |
| 10 | 状态机耦合假设恰好 4 个侦察 | 如果 `discoveries` 计数变化则破坏 | 使揭示循环数据长度驱动，保留 `feedN`/`pinN`/`tlN` + `data-scout` 约定文档（第 1 阶段）。 |
| 11 | 动作敏感性／易达性缺口 | 排除一些用户，易达性审查失败 | `prefers-reduced-motion` 处理；添加 ARIA + 键盘导航（第 1 阶段）。 |

---

## 附录 A——绑定约定（扩展时必须保留）

- **索引约定**：侦察 `N` 拥有 `#feedN`、`#pinN`、`#tlN`，以及侦察卡 `#scoutN` / `#txtN` / `#cntN`。一个 `step` 值通过这个共享索引驱动所有视图。
- **筛选属性**：每个可筛选内容元素带有 `data-scout="CS|PH|ME|NE"`；交叉验证 feed 项和交叉验证面板有意不带 `data-scout`，所以它们永不 dim。
- **状态类**：`.active/.crawling/.monitoring`（卡片生命周期），`.visible`（揭示），`.confirmed`（交叉验证光环），`.selected`（筛选卡片），`.dim`（被筛选内容），`.show`（活跃面板）。
- **时间轴**：`tToX()` 假设固定的 06:00–24:00 窗口；改变窗口意味着也改变 `buildTimeline()` 中的轴刻度。

## 附录 B——与其它文档的关系

- `DEVELOPMENT_PLAN.md` — 黑客松运营计划（时间表、伙伴映射、演示脚本、评审）。
- `DEMO_SCRIPT.md` — 3 分钟的叙述和评审常见问答。
- `README.md` — 一屏定向和文件索引。
- **本文档** — 从 `prototype.html` 衍生的工程架构 + 流程 + 规划。
