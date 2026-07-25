# Demo Script — 3 Minutes

## Minute 1: The Problem (0:00–1:00)

**Opening line:**
"Tokyo's best places have no websites, no Google Maps listings, and no English. They exist only in Japanese Instagram posts, local blogs, Twitter threads, and event PDFs."

**Visual cue:** Show a blank Google Maps search for "Kichijoji coffee" — generic chains appear. Then switch to the Scout Network with all 4 scouts in STANDBY.

**Key points to hit:**
- These shops are invisible to search engines
- The information is scattered across 4+ platforms in Japanese
- Even Japanese speakers can't monitor all of them daily

---

## Minute 2: The Swarm (1:00–2:00)

**Action:** Click "Deploy scouts."

**Narration while scouts activate:**
"Instead of one chatbot, we built four specialized agents. Each one monitors one corner of the Japanese internet."

**Scout by scout breakdown (as they appear):**

1. *Coffee Scout activates* — "Coffee Scout watches Instagram hashtags. It found 7 posts tagged #隠れ家. One account posted at 6 AM today — a spring blend that will be deleted by tonight. Our scout caught it. A search engine never would have."

2. *Paper Hunter activates* — "Paper Hunter reads local blogs. Kichijoji Walker just published about a zine shop's new stock — 30 copies, no reprint."

3. *Market Eye activates* — "Market Eye polls event APIs. It found today's market schedule with 23 stalls — and knows from historical data that stall 7 sells out by 2 PM."

4. *Night Ear activates* — "Night Ear tracks Twitter. A jazz venue confirmed tonight's show an hour ago. 20 seats."

**Key move:** Let each scout's find counter increment visibly. Let the feed populate. Don't rush past it — this is the "wow" moment.

---

## Minute 3: The Trust (2:00–3:00)

**Action:** Scroll to the cross-verify item (green-highlighted) and the xref panel at the bottom.

**Narration:**
"The real power of a swarm is cross-verification. Blue Cat Coffee was found by three scouts independently — Coffee Scout on Instagram, Paper Hunter on a blog, and Market Eye on the event site's recommendations. When three separate agents, crawling three separate platforms, all point to the same hidden spot, you know it's real."

**Visual:** Cross-reference chain panel shows:
```
Instagram @aonekosha  +  Walker blog review  +  Market site link  =  Blue Cat Coffee
```

**Closing line:**
"This is not search. This is knowing where to look. The scouts never sleep. Tomorrow morning at 6 AM, they'll catch the next post before it disappears."

---

## Anticipated Judge Questions & Answers

**Q: How is this different from Google Maps?**
A: Every place in our demo has no Google Maps listing. No website. No English. We found them through Japanese Instagram posts and local blogs — platforms Google doesn't index well, especially for real-time perishable content.

**Q: How did you use Daytona?**
A: Each of the four scouts runs in its own Daytona sandbox — isolated Python environments that independently crawl their assigned data sources. If one crawler crashes, the other three keep working.

**Q: How did you use Qwen Cloud?**
A: All Japanese content analysis — extracting place names, hours, and sentiment from Japanese text — runs through Qwen Cloud. It understands Japanese nuance that English-first models miss.

**Q: What happens if a data source goes down?**
A: Each scout caches its last successful crawl. If the live source fails, it falls back to cached data and flags the entry as "last verified at [timestamp]."

**Q: Could this work for other neighborhoods?**
A: Yes — the scout definitions are parameterized by area. Deploy the same four scouts with "Shimokitazawa" or "Kuramae" as the target and they'll find the local equivalents.
