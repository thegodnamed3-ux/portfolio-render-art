import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { viewSrc } from "@/lib/photo-src";
import { originOf, useLightbox } from "@/components/Lightbox";
import { ensureCategories, getCategory } from "@/content/categories";
import { getPublishedShoot } from "@/lib/portfolio.functions";
import { usePhotoAlt } from "@/lib/alt";
import { FRAMES, useCategoryTitle, useI18n } from "@/lib/i18n";
import { useFadeIn } from "@/components/Frame";
import { cn } from "@/lib/utils";

/** TEST PAGE (/lab/<category>/<shoot>): one shoot as a page — big first frame, then every photo in a grid. */
export const Route = createFileRoute("/lab/$category_/$shoot")({
  loader: async ({ params }) => {
    await ensureCategories();
    const c = getCategory(params.category);
    if (!c) throw notFound();
    const s = await getPublishedShoot({ data: { id: params.shoot } });
    if (!s) throw notFound();
    return { slug: c.slug, s };
  },
  head: () => ({ meta: [{ title: "Test page — Gor Arsakjan" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: LabShoot,
});

function LabShoot() {
  const { slug, s } = Route.useLoaderData();
  const c = getCategory(slug)!;
  const title = useCategoryTitle();
  const { p } = useI18n();
  const { open } = useLightbox();
  const alt = usePhotoAlt()(s.category, s.title);
  const items = s.images.map((ph) => ({ src: viewSrc(ph), w: ph.w, h: ph.h, alt }));
  const where = [s.location, s.year].filter(Boolean).join(", ");
  const view = (i: number, el: Element) => open(items, i, s.title, { origin: originOf(el) });
  return (
    <main className="min-h-svh bg-[oklch(0.16_0_0)] pb-24 text-paper">
      <div aria-hidden className="h-24 md:h-28" />
      <div className="sticky top-[76px] z-30 mx-auto flex max-w-[1400px] px-4 md:px-10">
        <Link to="/lab/$category" params={{ category: slug }} className="meta rounded-full border border-white/15 bg-black/45 px-4 py-2 text-[0.6875rem] text-white/85 backdrop-blur-xl hover:text-white">← {title(c.slug, c.title)}</Link>
      </div>
      <div className="mx-auto max-w-[1400px] px-4 pt-10 md:px-10">
        <p className="meta text-[0.6875rem] text-paper/50">{title(c.slug, c.title)} · {s.count} {p(s.count, FRAMES)}{where ? ` · ${where}` : ""}</p>
        <h1 className="display mt-2 text-5xl leading-none md:text-7xl">{s.title}</h1>
      </div>
      <button type="button" onClick={(e) => view(0, e.currentTarget)} className="mx-auto mt-8 block w-full max-w-[1400px] px-4 md:px-10" aria-label="Open the first photo">
        <img src={s.images[0]!.src} alt={alt} style={{ viewTransitionName: `lab-cover-${s.id}` }} className="max-h-[78svh] w-full rounded-[14px] object-cover" />
      </button>
      <ul className="mx-auto mt-2 max-w-[1400px] columns-2 gap-2 px-4 md:columns-3 md:px-10 xl:columns-4">
        {s.images.slice(1).map((ph, k) => <Tile key={k} ph={ph} alt={alt} onOpen={(el) => view(k + 1, el)} />)}
      </ul>
    </main>
  );
}

function Tile({ ph, alt, onOpen }: { ph: { sm: string; src: string; w: number; h: number }; alt: string; onOpen: (el: Element) => void }) {
  const fade = useFadeIn();
  return (
    <li className="mb-2 break-inside-avoid overflow-hidden rounded-[10px] bg-white/[0.04]">
      <button type="button" onClick={(e) => onOpen(e.currentTarget)} className="block h-full w-full cursor-zoom-in">
        <img ref={fade.ref} onLoad={fade.onLoad} onError={fade.onError} src={ph.sm} srcSet={`${ph.sm} 600w, ${ph.src} 1240w`} sizes="(min-width: 768px) 30vw, 48vw" alt={alt} loading="lazy" decoding="async"
          className={cn("h-full w-full object-cover transition-opacity duration-500", fade.loaded ? "opacity-100" : "opacity-0")} style={{ aspectRatio: `${ph.w} / ${ph.h}` }} />
      </button>
    </li>
  );
}
