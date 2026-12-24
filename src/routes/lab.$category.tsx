import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ensureCategories, getCategory, internalCategories } from "@/content/categories";
import { getPublishedSessions } from "@/lib/portfolio.functions";
import { usePhotoAlt } from "@/lib/alt";
import { FRAMES, useCategoryTitle, useI18n } from "@/lib/i18n";
import { useFadeIn } from "@/components/Frame";
import { cn } from "@/lib/utils";
import type { Session } from "@/content/sessions";

/**
 * TEST PAGE (/lab/<category>): a calmer way to browse a discipline — an ordinary page with big covers,
 * a strip of frames under each, and its own link. The live site still uses the glass explorer.
 */
export const Route = createFileRoute("/lab/$category")({
  loader: async ({ params }) => {
    await ensureCategories();
    const c = getCategory(params.category);
    if (!c || c.videos.length) throw notFound();
    const sessions = await getPublishedSessions({ data: { category: c.slug } });
    return { slug: c.slug, sessions };
  },
  head: () => ({ meta: [{ title: "Test page — Gor Arsakjan" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: LabCategory,
});

function LabCategory() {
  const { slug, sessions } = Route.useLoaderData();
  const c = getCategory(slug)!;
  const title = useCategoryTitle();
  const { p } = useI18n();
  const total = sessions.reduce((n, s) => n + s.count, 0);
  return (
    <main className="min-h-svh bg-[oklch(0.16_0_0)] pb-24 text-paper">
      <div className="mx-auto max-w-[1400px] px-4 pt-24 md:px-10 md:pt-32">
        <p className="meta text-[0.6875rem] text-paper/50">Test page · {String(sessions.length).padStart(2, "0")} shoots · {total} {p(total, FRAMES)}</p>
        <h1 className="display mt-2 text-5xl leading-none md:text-7xl">{title(c.slug, c.title)}.</h1>
      </div>

      {/* Category pills: glass only here, sticking to the top while scrolling. */}
      <div className="sticky top-[76px] z-30 mx-auto mt-6 flex max-w-[1400px] px-4 md:px-10">
        <nav className="flex max-w-full flex-wrap gap-1 rounded-[22px] border border-white/15 bg-black/45 p-1 shadow-[0_6px_24px_rgb(0_0_0/0.35)] backdrop-blur-xl">
          {internalCategories.filter((x) => !x.videos.length).map((x) => (
            <Link key={x.slug} to="/lab/$category" params={{ category: x.slug }} className={cn("rounded-full px-3.5 py-1.5 text-[0.625rem] uppercase tracking-[0.14em] transition-colors md:px-4 md:py-2 md:text-[0.6875rem]", x.slug === slug ? "bg-white text-black" : "text-white/75 hover:bg-white/10 hover:text-white")}>
              {title(x.slug, x.title)}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mx-auto mt-8 grid max-w-[1400px] gap-x-8 gap-y-14 px-4 md:mt-12 md:grid-cols-2 md:px-10 xl:grid-cols-3">
        {sessions.map((s, i) => <ShootCard key={s.id} s={s} slug={slug} eager={i < 3} />)}
      </div>
      {sessions.length === 0 && <p className="meta py-24 text-center text-paper/40">No photoshoots here yet.</p>}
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
    <Link to="/lab/$category/$shoot" params={{ category: slug, shoot: s.id }} className="group block">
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
