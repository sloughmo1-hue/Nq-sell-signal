const ALLOWED_ORIGIN = "https://sloughmo1-hue.github.io";
const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
};
function xmlText(value) {
  return String(value || "")
    .replace(/<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&#(\\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/\\s+/g, " ").trim();
}
function tag(block, name) {
  const match = block.match(new RegExp("<" + name + "(?:\\\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return match ? xmlText(match[1]) : "";
}
function parseFeed(xml) {
  const blocks = xml.match(/<item(?:\\s[^>]*)?>[\\s\\S]*?<\\/item>/gi) || [];
  return blocks.slice(0, 8).map(block => {
    const sourceMatch = block.match(/<source(?:\\s[^>]*)?>([\\s\\S]*?)<\\/source>/i);
    return {
      title: tag(block, "title"),
      url: tag(block, "link"),
      publishedAt: tag(block, "pubDate"),
      source: sourceMatch ? xmlText(sourceMatch[1]) : "News result",
      snippet: tag(block, "description").slice(0, 500)
    };
  }).filter(item => item.title && item.url && /^https?:\\/\\//i.test(item.url));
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
    const googleUrl = "https://news.google.com/rss/search?q=" + encodeURIComponent(query) + "&hl=en-US&gl=US&ceid=US:en";
    const bingUrl = "https://www.bing.com/news/search?q=" + encodeURIComponent(query) + "&format=rss";
    const providers = [
      { name: "Google News", url: googleUrl },
      { name: "Bing News", url: bingUrl }
    ];
    const failures = [];
    for (const provider of providers) {
      try {
        const response = await fetch(provider.url, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; NQSignalPro/1.0)" },
          cf: { cacheTtl: 300, cacheEverything: true }
        });
        if (!response.ok) {
          failures.push(provider.name + " HTTP " + response.status);
          continue;
        }
        const xml = await response.text();
        const articles = parseFeed(xml);
        if (!articles.length) {
          failures.push(provider.name + " returned no readable headlines");
          continue;
        }
        return Response.json({
          event, query, provider: provider.name,
          researchedAt: new Date().toISOString(), articles,
          note: "Headlines are search results, not verified analyst consensus or a causal market forecast."
        }, { headers: { ...cors, "Cache-Control": "public, max-age=300" } });
      } catch (error) {
        failures.push(provider.name + ": " + String(error.message || error));
      }
    }
    return Response.json({
      error: "All news feeds are temporarily unavailable.",
      event, details: failures
    }, { status: 502, headers: cors });
  }
};