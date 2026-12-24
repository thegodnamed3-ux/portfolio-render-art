/** Width and height from the first bytes of a JPEG, PNG or WebP file (no decoding), or null. */
export function imageSize(b: Uint8Array): { w: number; h: number } | null {
  // PNG: IHDR right after the signature.
  if (b[0] === 0x89 && b[1] === 0x50 && b.length > 24) return { w: (b[16]! << 24 | b[17]! << 16 | b[18]! << 8 | b[19]!) >>> 0, h: (b[20]! << 24 | b[21]! << 16 | b[22]! << 8 | b[23]!) >>> 0 };
  // WebP: VP8 / VP8L / VP8X chunks.
  if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 && b.length > 30) {
    const kind = String.fromCharCode(b[12]!, b[13]!, b[14]!, b[15]!);
    if (kind === "VP8X") return { w: 1 + (b[24]! | b[25]! << 8 | b[26]! << 16), h: 1 + (b[27]! | b[28]! << 8 | b[29]! << 16) };
    if (kind === "VP8 ") return { w: (b[26]! | b[27]! << 8) & 0x3fff, h: (b[28]! | b[29]! << 8) & 0x3fff };
    if (kind === "VP8L") { const v = b[21]! | b[22]! << 8 | b[23]! << 16 | b[24]! << 24; return { w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff) }; }
  }
  // JPEG: walk the segments to the first SOF marker.
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1]!;
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      const len = b[i + 2]! << 8 | b[i + 3]!;
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        const h = b[i + 5]! << 8 | b[i + 6]!, w = b[i + 7]! << 8 | b[i + 8]!;
        // EXIF rotation is not read here: portrait phone photos may report landscape sizes; the studio fixes that on "Optimise for web".
        return { w, h };
      }
      i += 2 + len;
    }
  }
  return null;
}
