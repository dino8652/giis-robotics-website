// Club Pass: every account gets a pass id (tagged on its Resend contact) and a QR code.
// The QR holds an encrypted token, so scanning it never reveals the holder's email;
// /pass/<token> decrypts it, checks the contact still holds that pass, and lets crew check people in.
import { siteUrl } from "@/lib/site-url";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const ALPHA = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O/1/I
export function newPassId() {
  const b = randomBytes(8);
  const s = Array.from(b, (x) => ALPHA[x % 32]).join("");
  return `RC-${s.slice(0, 4)}-${s.slice(4)}`;
}

function key() {
  const s = process.env.AUTH_SECRET || (process.env.NODE_ENV === "production" ? "" : "dev-only-secret-change-me-dev-only-secret");
  if (!s) throw new Error("AUTH_SECRET is not set");
  return createHash("sha256").update(`pass:${s}`).digest();
}

export function passToken(email: string, passId: string) {
  const iv = createHash("sha256").update(`iv:${passId}:${email}`).digest().subarray(0, 12); // stable: same pass, same QR
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(`${passId}|${email}`, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString("base64url");
}

export function readPassToken(token: string): { email: string; passId: string } | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 30) return null;
    const d = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    const [passId, email] = Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8").split("|");
    return passId && email ? { passId, email } : null;
  } catch { return null; }
}

export const passUrl = (token: string) => `${siteUrl()}/pass/${token}`;

// The numbers printed on the card. The card number is derived from the pass id; the AUTH code is
// signed with AUTH_SECRET, so crew can confirm a pass by eye when a QR code won't scan.
export function cardNumber(passId: string) {
  const h = createHash("sha256").update(`card:${passId}`).digest();
  const d = Array.from(h.subarray(0, 12), (x) => String(x % 10)).join("");
  return `2026 ${d.slice(0, 4)} ${d.slice(4, 8)} ${d.slice(8, 12)}`;
}
export function authCode(passId: string) {
  return createHash("sha256").update(`auth:${passId}:${key().toString("hex")}`).digest().subarray(0, 4).readUInt32BE(0).toString(36).toUpperCase().padStart(6, "0").slice(-6);
}
export const VALID_THRU = "08/27"; // end of the 2026–27 season
export function cardDetails(passId: string) {
  return { cardNo: cardNumber(passId), auth: authCode(passId), validThru: VALID_THRU };
}
