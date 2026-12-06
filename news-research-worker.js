const ALLOWED_ORIGIN = "https://sloughmo1-hue.github.io";
const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
};
function xmlText(value) {
  return String(value || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, " ").trim();
}
function tag(block, name) {
  const match = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return match ? xmlText(match[1]) : "";
}
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (url.pathname === "/health") return Response.json({ ok: true, service: "NQ Signal Pro News Research" }, { headers: cors });
    if (url.pathname !== "/research") return Response.json({ error: "Use /research?event=..." }, { status: 404, headers: cors });
    const event = (url.searchParams.get("event") || "").slice(0, 120).trim();
    const period = (url.searchParams.get("period") || "").slice(0, 60).trim();
    if (!event) return Response.json({ error: "Missing event" }, { status: 400, headers: cors });
    const query = event + " " + period + " US economy Federal Reserve Nasdaq";
    const feedUrl = "https://news.google.com/rss/search?q=" + encodeURIComponent(query) + "&hl=en-US&gl=US&ceid=US:en";
    try {
      const response = await fetch(feedUrl, { headers: { "User-Agent": "Mozilla/5.0 NQSignalProNewsResearch/1.0" }, cf: { cacheTtl: 300, cacheEverything: true } });
      if (!response.ok) throw new Error("News feed HTTP " + response.status);
      const xml = await response.text();
      const blocks = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
      const articles = blocks.slice(0, 8).map(block => {
        const sourceMatch = block.match(/<source(?:\\s[^>]*)?>([\\s\\S]*?)<\/source>/i);
        return {
          title: tag(block, "title"),
          url: tag(block, "link"),
          publishedAt: tag(block, "pubDate"),
          source: sourceMatch ? xmlText(sourceMatch[1]) : "Google News result",
          snippet: tag(block, "description").slice(0, 500)
        };
      }).filter(item => item.title && item.url && /^https?:\/\//i.test(item.url));
      return Response.json({ event, query, researchedAt: new Date().toISOString(), articles, note: "Headlines are search results, not verified analyst consensus or a causal market forecast." }, { headers: { ...cors, "Cache-Control": "public, max-age=300" } });
    } catch (error) {
      return Response.json({ error: String(error.message || error), event }, { status: 502, headers: cors });
    }
  }
};
