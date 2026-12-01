import { site } from "@/lib/site";

// The canonical public address (the apex redirects to www). Safe at build time: never throws.
const raw = (process.env.SITE_URL || "").trim().replace(/\/$/, "");
export const ORIGIN = raw && !/localhost|127\.0\.0\.1/.test(raw) ? raw : process.env.NODE_ENV === "production" ? "https://www.giisrobotics.com" : raw || "http://localhost:3001";

export const jsonLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${ORIGIN}/#org`,
      name: site.name,
      alternateName: "GIIS Robotics",
      url: ORIGIN,
      logo: `${ORIGIN}/assets/brand/logo-square.jpg`,
      email: site.email,
      foundingDate: String(site.established),
      sameAs: [site.instagram.url, site.sponsor.url],
      parentOrganization: { "@type": "EducationalOrganization", name: "Global Indian International School (GIIS), Singapore" },
    },
    { "@type": "WebSite", "@id": `${ORIGIN}/#site`, url: ORIGIN, name: site.name, publisher: { "@id": `${ORIGIN}/#org` }, inLanguage: "en" },
    {
      "@type": "Event",
      name: "RWCC 2026: Circuit Cruisers",
      description: "Autonomous maze-robot challenge at the Robotics World Championship Competition, hosted at GIIS SMART Campus, Singapore.",
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: "GIIS SMART Campus",
        address: { "@type": "PostalAddress", streetAddress: "27 Punggol Field Walk", addressLocality: "Singapore", postalCode: "828649", addressCountry: "SG" },
      },
      organizer: { "@id": `${ORIGIN}/#org` },
      image: `${ORIGIN}/assets/brand/share.jpg`,
    },
  ],
});
