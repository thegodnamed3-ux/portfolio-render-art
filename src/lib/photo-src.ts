/**
 * Which file the fullscreen viewer opens: the light website copy ("-web", ≤2560px WebP) once the
 * studio has made it, otherwise the original as before.
 */
export const viewSrc = (p: { src: string; full: string }) => (/-web\.(webp|jpg)(\?|$)/.test(p.src.split("?")[0] ?? "") ? p.src : p.full);

/** In the browser: fetch the first photos before the page changes (at most ~0.7 s), so it slides in already filled. */
export async function warmUp(urls: string[]) {
  if (typeof window === "undefined" || !urls.length) return;
  const load = (u: string) => new Promise<void>((done) => { const img = new Image(); img.onload = img.onerror = () => done(); img.src = u; img.decode?.().then(() => done(), () => done()); });
  await Promise.race([Promise.all(urls.map(load)), new Promise((r) => setTimeout(r, 700))]);
}
