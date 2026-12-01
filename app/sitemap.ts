import type { MetadataRoute } from "next";
import { ORIGIN } from "@/lib/seo";

const pages: [string, number][] = [["/", 1], ["/gui", 0.9], ["/events", 0.9], ["/about", 0.7], ["/merch", 0.8], ["/merch/hoodie", 0.7], ["/merch/drifit", 0.7], ["/merch/cotton", 0.7], ["/contact", 0.6]];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(([p, priority]) => ({ url: `${ORIGIN}${p === "/" ? "" : p}`, changeFrequency: "weekly", priority }));
}
