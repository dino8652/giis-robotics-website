import type { Metadata, Viewport } from "next";
import { Archivo, Geist_Mono, JetBrains_Mono } from "next/font/google";
import { site } from "@/lib/site";
import { ORIGIN as origin, jsonLd } from "@/lib/seo";
import "./globals.css";
import "./terminal.css";

// Archivo with its width axis: 125% for display, 100% for text (DESIGN.md §3).
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const jbmono = JetBrains_Mono({ variable: "--font-jbmono", subsets: ["latin"], weight: ["400", "500", "700", "800"] });


export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: { default: site.name, template: `%s · ${site.name}` },
  description: `${site.name}, Singapore. ${site.tagline.join(" ")} Student robotics since ${site.established}.`,
  applicationName: site.name,
  keywords: ["GIIS Robotics Club", "robotics club Singapore", "student robotics", "RWCC 2026", "Circuit Cruisers", "GIIS Singapore", "Hack Club HCB"],
  alternates: { canonical: "./" },
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
  icons: { icon: "/assets/img/mark.svg", apple: "/assets/brand/logo-square.jpg" },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_SG",
    url: "./",
    description: site.tagline.join(" "),
    images: [{ url: "/assets/brand/share.jpg", width: 1200, height: 630, alt: "GIIS Robotics Club: Build. Break. Obsess. Repeat." }],
  },
  twitter: { card: "summary_large_image", images: ["/assets/brand/share.jpg"] },
};

export const viewport: Viewport = { themeColor: "#eceef1" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${archivo.variable} ${geistMono.variable} ${jbmono.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()).replace(/</g, "\\u003c") }} />
        {children}
      </body>
    </html>
  );
}
