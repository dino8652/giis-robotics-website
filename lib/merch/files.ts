// File storage for orders. Uses Vercel Blob (private store) when BLOB_READ_WRITE_TOKEN is set; in
// development without it, files go to .data/merch-files. Files are never linked publicly: the
// site's own routes check who is asking, then stream them.
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { put, get } from "@vercel/blob";

export const blobConfigured = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const devDir = () => path.join(process.cwd(), ".data", "merch-files");
const canStore = () => blobConfigured() || process.env.NODE_ENV !== "production";
export const storageReady = canStore;

/** Save a file; returns the stored key (a Blob pathname or a local path), or null if storage is off. */
export async function saveFile(key: string, data: Buffer, contentType: string): Promise<string | null> {
  if (blobConfigured()) {
    const b = await put(key, data, { access: "private", contentType, addRandomSuffix: true });
    return b.pathname;
  }
  if (!canStore()) return null;
  const file = path.join(devDir(), key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, data);
  return `local:${key}`;
}

export async function readFile(stored: string): Promise<{ data: Buffer; type: string } | null> {
  if (stored.startsWith("local:")) {
    const rel = stored.slice(6);
    const file = path.resolve(devDir(), rel);
    if (!file.startsWith(devDir() + path.sep)) return null;
    try { return { data: await fs.readFile(file), type: typeFor(file) }; } catch { return null; }
  }
  if (!blobConfigured()) return null;
  const r = await get(stored, { access: "private" });
  if (!r || r.statusCode !== 200) return null;
  return { data: Buffer.from(await new Response(r.stream).arrayBuffer()), type: typeFor(stored) };
}

function typeFor(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  return ({ png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", heic: "image/heic", svg: "image/svg+xml" } as Record<string, string>)[ext || ""] || "application/octet-stream";
}
