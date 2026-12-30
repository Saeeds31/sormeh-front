// server/routes/sitemap.xml.ts
function escapeXml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export default defineEventHandler(async (event) => {
  const urls = await $fetch<
    Array<{
      loc: string;
      lastmod?: string;
      changefreq?: string;
      priority?: string;
    }>
  >("/api/sitemap-urls");

  if (!Array.isArray(urls) || urls.length === 0) {
    setResponseStatus(event, 503);
    setHeader(event, "Content-Type", "text/plain; charset=utf-8");
    return "Sitemap temporarily unavailable";
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .filter((u) => Boolean(u?.loc))
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>${
      u.lastmod ? `\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>` : ""
    }${
      u.changefreq
        ? `\n    <changefreq>${escapeXml(u.changefreq)}</changefreq>`
        : ""
    }${u.priority ? `\n    <priority>${escapeXml(u.priority)}</priority>` : ""}
  </url>`
  )
  .join("\n")}
</urlset>`;

  setHeader(event, "Content-Type", "application/xml; charset=utf-8");
  setHeader(
    event,
    "Cache-Control",
    "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400"
  );
  return xml;
});
