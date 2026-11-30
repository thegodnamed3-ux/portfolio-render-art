/**
 * Small JPEG copy of a photo (longest side ≤ 900px) for grids. Made in the browser, so the
 * original file is never touched. Returns null when the browser can't read the image.
 */
export async function makeThumb(source: Blob, max = 900): Promise<Blob | null> {
  try {
    const bmp = await createImageBitmap(source);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) { bmp.close(); return null; }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    return await new Promise<Blob | null>((r) => canvas.toBlob((b) => r(b), 'image/jpeg', 0.82));
  } catch {
    return null;
  }
}

/**
 * Light copy for the website: WebP (about a third smaller than JPEG at the same look), longest
 * side ≤ `max`. Browsers that can't write WebP from a canvas (older Safari) get a JPEG instead.
 * Returns the file and its extension, or null when the image can't be read.
 */
export async function makeWebCopy(source: Blob, max: number, quality = 0.82): Promise<{ blob: Blob; ext: 'webp' | 'jpg' } | null> {
  try {
    const bmp = await createImageBitmap(source);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) { bmp.close(); return null; }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const webp = await new Promise<Blob | null>((r) => canvas.toBlob((b) => r(b), 'image/webp', quality));
    if (webp && webp.type === 'image/webp') return { blob: webp, ext: 'webp' };
    const jpg = await new Promise<Blob | null>((r) => canvas.toBlob((b) => r(b), 'image/jpeg', quality));
    return jpg ? { blob: jpg, ext: 'jpg' } : null;
  } catch {
    return null;
  }
}
