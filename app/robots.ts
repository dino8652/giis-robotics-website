import type { MetadataRoute } from "next";
import { ORIGIN } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const off = ["/api/", "/account", "/pass/", "/merch/order/", "/merch/admin", "/merch/checkout"];
  const ai = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Google-Extended", "Applebot-Extended"];
  return { rules: [{ userAgent: "*", allow: "/", disallow: off }, { userAgent: ai, allow: "/", disallow: off }], sitemap: `${ORIGIN}/sitemap.xml`, host: ORIGIN };
}
