export const DEFAULT_SOURCES = [
  {
    id: "park-official",
    scout: "paper_hunter",
    label: "井の頭公園 公式",
    url: "https://www.kensetsu.metro.tokyo.lg.jp/jimusho/seibuk/inokashira/",
    category: "public-place",
  },
  {
    id: "park-guide",
    scout: "market_eye",
    label: "公園へ行こう！",
    url: "https://www.tokyo-park.or.jp/park/inokashira/index.html",
    category: "public-place",
  },
  {
    id: "nepo",
    scout: "night_ear",
    label: "NEPO 吉祥寺",
    url: "https://nepo.co.jp/",
    category: "music",
  },
  {
    id: "kichijoji-cafe-blog",
    scout: "coffee_scout",
    label: "吉祥寺カフェ記事",
    url: "https://koki08.hatenablog.com/entry/kichijoji-cafe",
    category: "coffee",
  },
];

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function textFromHtml(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function matchMeta(html, name) {
  const pattern = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']+)["']`, "i");
  return html.match(pattern)?.[1] || "";
}

function matchTitle(html) {
  return decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "").replace(/\s+/g, " ").trim();
}

export async function fetchPublicSource(source, { fetchImpl = fetch, timeoutMs = 6500 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const retrievedAt = new Date().toISOString();

  try {
    const response = await fetchImpl(source.url, {
      headers: {
        accept: "text/html,application/xhtml+xml",
        "user-agent": "Hidden-Tokyo-Scout/0.1 (+public-source-discovery)",
      },
      signal: controller.signal,
    });
    const html = await response.text();
    if (!response.ok) {
      throw new Error(`source returned ${response.status}`);
    }
    const text = textFromHtml(html);
    return {
      source,
      status: "success",
      data_status: "live",
      retrieved_at: retrievedAt,
      title: matchTitle(html) || source.label,
      description: matchMeta(html, "description") || "",
      excerpt: text.slice(0, 360),
      text: text.slice(0, 6000),
      http_status: response.status,
    };
  } catch (error) {
    return {
      source,
      status: "error",
      data_status: "cached",
      retrieved_at: retrievedAt,
      title: source.label,
      excerpt: "Live source unavailable for this run.",
      text: "",
      error: error instanceof Error ? error.message : "source fetch failed",
    };
  } finally {
    clearTimeout(timer);
  }
}

export function sourceHealth(results) {
  return {
    total: results.length,
    live: results.filter((item) => item.status === "success").length,
    failed: results.filter((item) => item.status !== "success").length,
  };
}
