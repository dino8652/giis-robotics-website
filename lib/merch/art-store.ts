// Uploaded artwork: stored privately, referenced by a signed token so an order can only point at a
// file this site stored (never at someone else's path or a URL).
import "server-only";
import { randomBytes } from "crypto";
import { signText, textSigOk } from "@/lib/limit";
import { saveFile, readFile } from "@/lib/merch/files";

export const artToken = (key: string) => `${key}|${signText(`merch-art:${key}`)}`;
export function artKey(token: string): string | null {
  const i = token.lastIndexOf("|");
  if (i < 1) return null;
  const key = token.slice(0, i);
  return textSigOk(`merch-art:${key}`, token.slice(i + 1)) ? key : null;
}

/** First bytes decide the type, not the file name or the browser's claim. */
export function sniffImage(b: Buffer): { ext: "png" | "jpg"; type: "image/png" | "image/jpeg" } | null {
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", type: "image/png" };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  return null;
}

export async function storeArt(data: Buffer, kind: { ext: string; type: string }) {
  const key = await saveFile(`merch/art/${randomBytes(12).toString("hex")}.${kind.ext}`, data, kind.type);
  return key ? artToken(key) : null;
}

/** The uploaded artwork as a data URI for rendering, or null. */
export async function artDataUri(token: string): Promise<string | null> {
  const key = artKey(token);
  if (!key) return null;
  const f = await readFile(key);
  if (!f) return null;
  const kind = sniffImage(f.data);
  return kind ? `data:${kind.type};base64,${f.data.toString("base64")}` : null;
}

/** Pixel size of a PNG or JPEG, read from its header (no decoding). */
export function imageSize(b: Buffer): { width: number; height: number } | null {
  const k = sniffImage(b);
  if (k?.ext === "png" && b.length > 24) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (k?.ext === "jpg") {
    let o = 2;
    while (o + 9 < b.length) {
      if (b[o] !== 0xff) { o++; continue; }
      const m = b[o + 1], len = b.readUInt16BE(o + 2);
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { width: b.readUInt16BE(o + 7), height: b.readUInt16BE(o + 5) };
      o += 2 + len;
    }
  }
  return null;
}
