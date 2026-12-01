// Tiny PNG helpers: write the physical resolution (pHYs chunk) so print shops read 300 DPI, and
// read width, height and DPI back for tests.

const TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(buf: Buffer) {
  let c = 0xffffffff;
  for (const b of buf) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Return the PNG with a pHYs chunk for `dpi` (replacing any existing one). */
export function setPngDpi(png: Buffer, dpi: number): Buffer {
  const ppm = Math.round(dpi / 0.0254);
  const chunks: Buffer[] = [png.subarray(0, 8)];
  let off = 8, inserted = false;
  while (off < png.length) {
    const len = png.readUInt32BE(off);
    const type = png.toString("ascii", off + 4, off + 8);
    const end = off + 12 + len;
    if (type !== "pHYs") chunks.push(png.subarray(off, end));
    if (type === "IHDR" && !inserted) {
      const data = Buffer.alloc(9);
      data.writeUInt32BE(ppm, 0); data.writeUInt32BE(ppm, 4); data[8] = 1; // unit: metre
      const td = Buffer.concat([Buffer.from("pHYs", "ascii"), data]);
      const out = Buffer.alloc(12 + 9);
      out.writeUInt32BE(9, 0); td.copy(out, 4); out.writeUInt32BE(crc32(td), 17);
      chunks.push(out);
      inserted = true;
    }
    off = end;
  }
  return Buffer.concat(chunks);
}

export function pngInfo(png: Buffer) {
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  let dpi: number | null = null, off = 8;
  while (off < png.length) {
    const len = png.readUInt32BE(off);
    if (png.toString("ascii", off + 4, off + 8) === "pHYs" && png[off + 16] === 1) dpi = Math.round(png.readUInt32BE(off + 8) * 0.0254);
    off += 12 + len;
  }
  const colourType = png[25];
  return { width, height, dpi, alpha: colourType === 6 || colourType === 4 };
}
