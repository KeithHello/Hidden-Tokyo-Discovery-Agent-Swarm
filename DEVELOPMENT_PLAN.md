# Hidden Tokyo Scout Network — Hackathon Development Plan

**Event**: Agent Forge AI Hackathon Tokyo
**Date**: July 25, 2026 (Saturday)
**Venue**: Minato City, Tokyo
**Time**: 10:00 AM – 6:00 PM (5.5 hours of dev time)
**Team**: 1–6 people
**Project**: 裏東京 Scout Network (Hidden Tokyo Discovery Agent Swarm)

---

## TL;DR

- **Core idea**: Four specialized AI scouts (Coffee Scout / Paper Hunter / Night Ear / Market Eye) crawl Japanese Instagram, local blogs, Twitter, and event APIs to discover hidden Tokyo spots that have no websites, no signs, and no presence on Google Maps.
- **Key tech**: Daytona sandboxes run per-scout Python crawlers → Qwen Cloud processes Japanese content → GMI Cloud orchestrates model switching → frontend renders a real-time intelligence feed showing the swarm in action.
- **Demo flow**: Deploy scouts → watch the live feed populate → cross-verify a discovery → show the final recommendation chain.
- **Why it wins**: Theme alignment (rooted in Tokyo local culture), innovation (swarm of specialized agents, not a chatbot), real problem solving (information fragmentation in Japanese local commerce), partner product usage (Daytona + Qwen Cloud + GMI Cloud all at code level).

---

## Product Goals

1. **Show the swarm working in real time** — not a static demo. Judges should see agents waking up, crawling, and reporting.
2. **Demonstrate cross-source verification** — at least one discovery confirmed by 3 independent data sources (Instagram + blog + event API).
3. **Prove cultural specificity** — all content genuinely rooted in Tokyo/Japan, not generic recommendations.

---

## User Stories

1. As a curious local, I open the app and see what four specialized scouts have discovered about Kichijoji since 6 AM.
2. As a hackathon judge, I watch each scout activate, see its find count increment, and understand which data source it's crawling.
3. As a skeptic, I see the cross-verify panel prove that Blue Cat Coffee was confirmed by three independent sources — I trust this recommendation.
4. As a time-pressed visitor, I notice the urgent badges ("closes in 2h", "tonight only") and prioritize accordingly.

---

## Technical Architecture

```
┌──────────────────────────────────────────────────────┐
│                   Frontend (HTML/CSS/JS)              │
│            Scout cards + live feed + cross-ref panel  │
└──────────────────────┬───────────────────────────────┘
                       │ API calls
┌──────────────────────▼───────────────────────────────┐
│              Agent Orchestrator (Python/FastAPI)       │
│    Dispatches 4 scouts, aggregates results, resolves  │
│              cross-references, serves API              │
└──────┬────────┬────────┬────────┬────────────────────┘
       │        │        │        │
  ┌────▼──┐ ┌──▼───┐ ┌──▼───┐ ┌──▼───┐
  │Coffee │ │Paper │ │Night │ │Market│
  │Scout  │ │Hunter│ │Ear   │ │Eye   │
  │(Dayt.)│ │(Dayt)│ │(Dayt)│ │(Dayt)│
  └───┬───┘ └──┬───┘ └──┬───┘ └──┬───┘
      │        │        │        │
  ┌───▼───┐┌──▼────┐┌──▼────┐┌──▼────┐
  │Instag.││Local  ││Twitter││Event  │
  │scrape ││blogs  ││search ││APIs   │
  └───────┘└───────┘└───────┘└───────┘
       │        │        │        │
  ┌────▼────────▼────────▼────────▼───┐
  │     Qwen Cloud (content analysis) │
  │  Japanese NLP + categorization    │
  └───────────────────────────────────┘
```

### Partner Stack Mapping

| Partner | Usage | Why |
|---------|-------|-----|
| Daytona | 4 sandbox instances, one per scout. Each runs a Python crawler targeting its specific data source. Sandbox isolation ensures one crawler crashing doesn't kill the others. | Sandboxed code execution for agents |
| Qwen Cloud | Japanese NLP on crawled content. Extracts place names, opening hours, sentiment, and urgency signals from Japanese text. | Deep reasoning for Japanese language |
| GMI Cloud | Unified API gateway to switch between models. Use Qwen for Japanese NLP, fall back to other models for English classification and summarization. | 200+ models, single API |
| Nosana | Optional: run heavier OCR/image analysis on Instagram posts if time permits. | Decentralized GPU for specialized models |
| Qoder | Agentic coding assistance during development. Expert Panel Mode to parallelize frontend + backend work. | Accelerate the build itself |
| ai& | Japan-local inference for latency-sensitive real-time feed updates. | Fast inference within Japan |

### Non-Hackathon Considerations
- Mercari API integration for actual purchase flow (bonus points if time permits, not in P0 scope)
- No persistent database — all data is ephemeral for the demo
- No user authentication — single demo session

---

## Data Sources & Pre-Crawling Strategy

### Seed Data (pre-crawled before hackathon)

| # | Source | Content | Scout |
|---|--------|---------|-------|
| 1 | Instagram hashtag search (#隠れ家, #吉祥寺カフェ) | 7 recent posts about Blue Cat Coffee | Coffee Scout |
| 2 | Kichijoji Walker blog RSS | Latest article about ZINE LAB restock | Paper Hunter |
| 3 | Twitter search (@hanchika_jam) | Confirmation of tonight's jazz show | Night Ear |
| 4 | tezukuriichi.jp event API | Today's market schedule with 23 stall details | Market Eye |
| 5 | Google Maps new reviews (Kichijoji area) | Recent reviews of obscure shops | Cross-reference |

**Strategy**: Pre-crawl 20–30 data points before the hackathon. Store as static JSON files. During the demo, the scouts "crawl" by reading these pre-fetched files (avoids live API failures). The animation of scouts "crawling" is real — they're just reading cached data for reliability.

### Live Data Upgrade (if time permits)
- Replace static JSON with real API calls via Daytona sandboxes
- Add fallback: if live API fails, fall back to cached data silently

---

## 5.5-Hour Development Timeline

### Hour 0: Pre-Hackathon Preparation (night before)

| # | Task | Owner | Output |
|---|------|-------|--------|
| 1 | Crawl 20–30 data points from Instagram, blogs, Twitter, event APIs | Dev 1 | `seed-data/` JSON files |
| 2 | Set up project repo with FastAPI scaffold + Daytona sandbox config | Dev 2 | GitHub repo |
| 3 | Prepare Qwen Cloud API key and test Japanese NLP pipeline | Dev 3 | Working test script |
| 4 | Design and export SVG scout avatars + category icons | Designer | `assets/` folder |
| 5 | Prepare demo script (3-minute storyboard) | PM | `demo-script.md` |

### Hour 1: 10:00–11:00 (Infrastructure + Tech Stack Workshop)

| # | Task | Owner |
|---|------|-------|
| 1 | Attend tech stack workshop (Daytona, Qwen Cloud, GMI Cloud) | All |
| 2 | Set up Daytona sandboxes (4 instances, one per scout) | Dev 1 |
| 3 | Configure GMI Cloud unified API with model routing | Dev 2 |
| 4 | Initialize Qwen Cloud for Japanese content analysis | Dev 3 |
| 5 | Start frontend scaffold (HTML structure, CSS design tokens) | Designer |

### Hour 2: 11:00–12:00 (Scout Backend)

| # | Task | Owner |
|---|------|-------|
| 1 | Build Coffee Scout: Instagram scraper → Qwen Cloud NLP → structured output | Dev 1 |
| 2 | Build Paper Hunter: blog RSS parser → Qwen Cloud categorization | Dev 2 |
| 3 | Build Night Ear: Twitter search → content extraction | Dev 3 |
| 4 | Build Market Eye: event API parser → time-urgency calculation | Dev 3 |
| 5 | Build orchestrator: dispatches scouts, aggregates, cross-references | Dev 1 |

### Hour 3: 12:00–13:00 (Lunch + Frontend)

| # | Task | Owner |
|---|------|-------|
| 1 | Lunch break | All |
| 2 | Build frontend scout cards with live status indicators | Designer + Dev 2 |
| 3 | Build live intelligence feed with staggered reveal animation | Designer |
| 4 | Connect frontend to orchestrator API | Dev 1 |
| 5 | Build cross-reference chain visualization | Designer |

### Hour 4: 13:00–14:00 (Integration + Polish)

| # | Task | Owner |
|---|------|-------|
| 1 | End-to-end integration test: deploy scouts → feed populates → cross-verify | All |
| 2 | Polish animation timing (staggered reveals, counter animations) | Designer |
| 3 | Add urgency badges and color coding | Designer |
| 4 | Write frontend fallback for API failures (graceful degradation) | Dev 1 |
| 5 | Test on mobile viewport (responsive) | Dev 2 |

### Hour 5: 14:00–15:00 (Demo Prep + Bug Fix)

| # | Task | Owner |
|---|------|-------|
| 1 | Dry run full demo 3 times | All |
| 2 | Fix any bugs found during dry runs | Dev 1 |
| 3 | Record screen capture as backup (in case live fails) | PM |
| 4 | Prepare one-liner answers for judging questions | PM |
| 5 | Verify all partner product integrations are visible at code level | Dev 1 |

### Hour 5.5: 15:00–16:00 (Final Polish + Submit)

| # | Task | Owner |
|---|------|-------|
| 1 | Final polish on CSS and animation | Designer |
| 2 | Deploy to live URL (Daytona or Cloud Run) | Dev 2 |
| 3 | Submit project before 16:00 deadline | PM |
| 4 | Prepare 3-minute demo presentation | PM |

---

## 3-Minute Demo Script

### Minute 1: The Problem (0:00–1:00)

**Opening line**: "Tokyo's best places have no websites, no Google Maps listings, and no English. They exist only in Japanese Instagram posts, local blogs, Twitter threads, and event PDFs. If you don't read Japanese, you will never find them. If you do read Japanese, you still have to monitor four different platforms every day."

**Visual**: Show a blank Google Maps search for "Kichijoji coffee" → generic chain results. Then show the four scout cards in standby mode.

### Minute 2: The Swarm (1:00–2:00)

**Action**: Click "Deploy scouts."

**Narration**: "Instead of one chatbot, we built four specialized agents. Each one monitors one corner of the Japanese internet. Coffee Scout watches Instagram hashtags. Paper Hunter reads local blogs. Night Ear tracks Twitter for live music. Market Eye polls event APIs."

**Visual**: Scouts wake up one by one — status lights turn green, find counters increment, feed items appear. Pause briefly at each scout so judges absorb what's happening.

**Punch moment**: When Coffee Scout reports "7 posts, 1 post scheduled for deletion tonight" — "This post will be gone by tomorrow. Our scout caught it. A search engine would never have seen it."

### Minute 3: The Trust (2:00–3:00)

**Action**: Scroll to the cross-verify feed item and the xref panel at the bottom.

**Narration**: "The real power of a swarm is cross-verification. Blue Cat Coffee was found by all three scouts independently — Instagram, a blog, and the market site. When three separate agents, crawling three separate platforms, all point to the same hidden spot, you know it's real."

**Visual**: Cross-ref chain panel shows: Instagram @aonekosha + Walker blog review + Market site link = Blue Cat Coffee.

**Closing line**: "This is not search. This is knowing where to look. And the scouts never sleep."

---

## Judging Criteria Alignment

| Criteria | How We Score |
|----------|-------------|
| Theme Alignment (Tokyo/Japan) | All content is Japanese-language sourced, about real Tokyo locations, in Japanese cultural categories (kissaten, zine, jazz livehouse, craft market) |
| Innovation | Swarm of specialized agents — not one chatbot. Cross-source verification. Time-urgent, perishable intelligence (posts that will be deleted, events that will end) |
| Real-Life Problem Solving | Solves the real fragmentation of Japanese local commerce information. These shops literally cannot be found on Google Maps |
| Partner Product Usage | Daytona (4 sandboxes), Qwen Cloud (Japanese NLP on all crawled content), GMI Cloud (API orchestration), Nosana (optional OCR), Qoder (dev acceleration), ai& (Japan-local real-time inference) |

---

## Risk Assessment & Mitigation

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| Live API rate limiting (Instagram, Twitter) | High | Pre-crawl all data as static JSON. Scouts read cached data during demo |
| Daytona sandbox startup delay | Medium | Start sandboxes during tech stack workshop (Hour 1) |
| Qwen Cloud Japanese NLP accuracy issues | Medium | Pre-process all Japanese text manually for accuracy. Qwen used for demo flow, not real-time analysis of unknown content |
| Demo laptop fails | Low | Record screen capture backup. Deploy live URL as primary |
| Team member absent | Low | Cross-train on all components. Every dev knows the full stack |
| Wifi issues at venue | Medium | Entire app runs locally except API calls. Cache all API responses |

---

## Non-Goals (Explicitly Out of Scope)

- Real-time live crawling — all data is pre-fetched for demo reliability
- User authentication or personalization
- Persistent database or user history
- Mobile app — web only for the hackathon
- Mercari purchase integration (bonus if time allows, not required)
- Multi-language support beyond Japanese source content
- Map-based exploration UI (focus on the scout feed)

---

## Success Metrics for Demo Day

- [ ] All 4 scouts activate and show crawling animation
- [ ] At least 4 discoveries appear in the feed with correct scout attribution
- [ ] At least 1 discovery is cross-verified by 3 sources
- [ ] Cross-reference chain panel renders correctly
- [ ] Demo runs within 3 minutes
- [ ] All 6 partner products visible at code level (judges check this)
- [ ] Backup recording exists in case of live failure
