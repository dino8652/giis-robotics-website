// The public address of the site, used in emails, QR codes and pass links. In production it must be
// set to the real address: a missing or localhost value would put localhost links in every email.
export function siteUrl() {
  let u = (process.env.SITE_URL || "").trim().replace(/\/$/, "");
  // Vercel preview deployments have their own address, so links in test emails point at the preview.
  if (!u && process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) u = `https://${process.env.VERCEL_URL}`;
  const prod = process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build";
  if (prod && (!u || /localhost|127\.0\.0\.1/.test(u))) throw new Error("SITE_URL must be set to the public https address in production");
  return u || "http://localhost:3001";
}
