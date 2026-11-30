/**
 * Which file the fullscreen viewer opens: the light website copy ("-web", ≤2560px WebP) once the
 * studio has made it, otherwise the original as before.
 */
export const viewSrc = (p: { src: string; full: string }) => (/-web\.(webp|jpg)(\?|$)/.test(p.src.split("?")[0] ?? "") ? p.src : p.full);
