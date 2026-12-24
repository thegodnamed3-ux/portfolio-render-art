import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { withLang } from "@/lib/seo";
import { VideoGallery } from "@/components/Gallery";
import { warmUp } from "@/lib/photo-src";
import { useFadeIn } from "@/components/Frame";
import { ensureCategories, getCategory, internalCategories } from "@/content/categories";
import type { Session } from "@/content/sessions";
import { getPublishedSessions } from "@/lib/portfolio.functions";
import { usePhotoAlt } from "@/lib/alt";
import { FILMS, FRAMES, useCategoryTitle, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/$category")({
  loader: async ({ params }) => {
    await ensureCategories();
    const c = getCategory(params.category);
    if (!c) throw notFound();
    const sessions = c.videos.length ? [] : await getPublishedSessions({ data: { category: c.slug } });
    await warmUp(sessions.slice(0, 3).flatMap((x) => [x.cover.sm, ...x.images.slice(1, 5).map((i) => i.sm)]));
    return { slug: c.slug, sessions };
  },
  head: (ctx) => {
    const loaderData = ctx.loaderData;
    const c = loaderData ? getCategory(loaderData.slug) : undefined;
    if (!c) return { meta: [{ title: "Not found — Gor Arsakjan" }, { name: "robots", content: "noindex" }] };
    const title = `${c.title} — Gor Arsakjan`;
    const image = loaderData?.sessions[0]?.cover.src ?? (c.videos[0] ? `https://i.ytimg.com/vi/${c.videos[0].id}/hqdefault.jpg` : undefined);
    return withLang(ctx, {
      meta: [
        { title },
        { name: "description", content: c.description },
        { property: "og:title", content: title },
        { property: "og:description", content: c.description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
      ],
    }, { categorySlug: c.slug, categoryTitle: c.title });
  },
  component: CategoryPage,
});

/**
 * A discipline as an ordinary page: one quiet row of categories that sticks to the top, then each shoot as a
 * big cover with a strip of frames from inside. A shoot opens on its own page (/gallery/<category>/<shoot>).
 */
function CategoryPage() {
  const { slug, sessions } = Route.useLoaderData();
  const c = getCategory(slug)!;
  const title = useCategoryTitle();
  const { t, p } = useI18n();
  const total = sessions.reduce((n, s) => n + s.count, 0);
  const isVideo = c.videos.length > 0;
  return (
    <main className="min-h-svh bg-[oklch(0.16_0_0)] pb-24 text-paper">
      <div className="mx-auto max-w-[1400px] px-4 pt-6 md:px-10 md:pt-8">
        <Link to="/" className="wordmark text-[1.0625rem] text-paper/85 hover:text-paper">Gor Arsakjan</Link>
      </div>
      <div className="mx-auto max-w-[1400px] px-4 pt-12 md:px-10 md:pt-20">
        <p className="meta text-[0.6875rem] text-paper/50">
          {isVideo ? `${c.videos.length} ${p(c.videos.length, FILMS)}` : `${String(sessions.length).padStart(2, "0")} · ${total} ${p(total, FRAMES)}`}
        </p>
        <h1 className="display mt-2 text-5xl leading-none md:text-7xl">{title(c.slug, c.title)}.</h1>
      </div>

      {/* Categories: one quiet row of words that sticks to the very top; on phones it slides sideways. */}
      <div className="sticky top-0 z-30 mt-6 border-b border-white/10 bg-[oklch(0.16_0_0/0.86)] backdrop-blur-md" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <nav className="relative mx-auto max-w-[1400px]" aria-label={t("ar.cats")}>
          <div className="flex gap-6 overflow-x-auto px-4 [scrollbar-width:none] md:gap-8 md:px-10 [&::-webkit-scrollbar]:hidden">
            {internalCategories.map((x) => (
              <Link key={x.slug} to="/$category" params={{ category: x.slug }} replace
                className={cn("meta relative shrink-0 whitespace-nowrap py-4 text-[0.6875rem] transition-colors", x.slug === slug ? "text-paper after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-paper" : "text-paper/50 hover:text-paper")}>
                {title(x.slug, x.title)}
              </Link>
            ))}
            <span aria-hidden className="w-2 shrink-0" />
          </div>
          {/* A soft edge on the right says the row goes on. */}
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[oklch(0.16_0_0)] to-transparent md:hidden" />
        </nav>
      </div>

      {isVideo ? (
        <div className="mx-auto mt-8 max-w-[1400px] px-4 md:mt-12 md:px-10"><VideoGallery videos={c.videos} /></div>
      ) : (
        <div className="mx-auto mt-8 grid max-w-[1400px] gap-x-8 gap-y-14 px-4 md:mt-12 md:grid-cols-2 md:px-10 xl:grid-cols-3">
          {sessions.map((s, i) => <ShootCard key={s.id} s={s} slug={slug} eager={i < 3} />)}
        </div>
      )}
      {!isVideo && sessions.length === 0 && <p className="meta py-24 text-center text-paper/40">{t("pf.none")}</p>}

      <footer className="meta mx-auto mt-24 flex max-w-[1400px] items-center justify-between border-t border-white/10 px-4 pt-6 text-paper/50 md:px-10">
        <Link to="/" className="wordmark text-paper">Gor Arsakjan</Link>
        <Link to="/" hash="contact" className="hover:text-paper">{t("book.l1")} {t("book.l2").replace(/\.$/, "")}</Link>
      </footer>
    </main>
  );
}
/** A big cover, then a strip of frames from inside: no hint needed to see it is a set of photos. */
function ShootCard({ s, slug, eager }: { s: Session; slug: string; eager: boolean }) {
  const alt = usePhotoAlt()(s.category, s.title);
  const { p } = useI18n();
  const fade = useFadeIn();
  const strip = s.images.slice(1, 5);
  const more = s.count - 1 - strip.length;
  const where = [(s as Session & { location?: string | null }).location, (s as Session & { year?: number | null }).year].filter(Boolean).join(", ");
  return (
    <Link to="/gallery/$category/$shoot" params={{ category: slug, shoot: s.id }} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-white/[0.04]">
        <img
          ref={fade.ref} onLoad={fade.onLoad} onError={fade.onError}
          src={s.cover.sm} srcSet={`${s.cover.sm} 600w, ${s.cover.src} 1240w`} sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 92vw"
          alt={alt} loading={eager ? "eager" : "lazy"} decoding="async"
          style={{ viewTransitionName: `lab-cover-${s.id}` }}
          className={cn("h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.03]", fade.loaded ? "opacity-100" : "opacity-0")}
        />
      </div>
      <div className="mt-1.5 grid grid-cols-4 gap-1.5">
        {strip.map((ph, k) => (
          <div key={k} className="relative aspect-square overflow-hidden rounded-[8px] bg-white/[0.04]">
            <img src={ph.sm} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
            {k === strip.length - 1 && more > 0 && <span className="meta absolute inset-0 grid place-items-center bg-black/55 text-[0.75rem] text-white">+{more}</span>}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <span className="display min-w-0 truncate text-2xl">{s.title}</span>
        <span className="meta shrink-0 text-[0.6875rem] text-paper/55">{s.count} {p(s.count, FRAMES)} <span aria-hidden className="inline-block transition-transform duration-300 group-hover:translate-x-0.5">→</span></span>
      </div>
      {where && <p className="meta mt-1 text-[0.6875rem] text-paper/45">{where}</p>}
    </Link>
  );
}
