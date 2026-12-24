import { Link, createFileRoute, notFound } from "@tanstack/react-router";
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
  const alt = usePhotoAlt()(s.category, s.title);
  const where = [s.location, s.year].filter(Boolean).join(", ");
  return (
    <main className="min-h-svh bg-[oklch(0.16_0_0)] pb-24 text-paper">
      <div className="mx-auto max-w-[1400px] px-4 pt-14 md:px-10 md:pt-20">
        {/* No floating buttons: phones go back with the gesture or the back button; computers get a quiet link. */}
        <Link to="/lab/$category" params={{ category: slug }} className="link-u meta mb-6 hidden text-[0.6875rem] text-paper/55 hover:text-paper md:inline-block">← {title(c.slug, c.title)}</Link>
        <p className="meta text-[0.6875rem] text-paper/50">{title(c.slug, c.title)} · {s.count} {p(s.count, FRAMES)}{where ? ` · ${where}` : ""}</p>
        <h1 className="display mt-2 text-5xl leading-none md:text-7xl">{s.title}</h1>
      </div>
      {/* No viewer: the photos are simply large on the page — one per row on phones, two or three on computers. */}
      <img src={s.images[0]!.src} alt={alt} className="mx-auto mt-8 block max-h-[82svh] w-full max-w-[1400px] object-cover px-4 md:rounded-[14px] md:px-10" />
      <ul className="mx-auto mt-2 max-w-[1400px] gap-2 px-4 sm:columns-2 md:px-10 xl:columns-3">
        {s.images.slice(1).map((ph, k) => <Tile key={k} ph={ph} alt={alt} />)}
      </ul>
    </main>
  );
}

function Tile({ ph, alt }: { ph: { sm: string; src: string; w: number; h: number }; alt: string }) {
  const fade = useFadeIn();
  return (
    <li className="mb-2 break-inside-avoid overflow-hidden rounded-[10px] bg-white/[0.04]">
      <img ref={fade.ref} onLoad={fade.onLoad} onError={fade.onError} src={ph.sm} srcSet={`${ph.sm} 600w, ${ph.src} 1240w`} sizes="(min-width: 1280px) 30vw, (min-width: 640px) 46vw, 92vw" alt={alt} loading="lazy" decoding="async"
        className={cn("block h-auto w-full transition-opacity duration-500", fade.loaded ? "opacity-100" : "opacity-0")} style={{ aspectRatio: `${ph.w} / ${ph.h}` }} />
    </li>
  );
}
