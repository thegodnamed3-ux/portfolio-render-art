import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { viewSrc } from "@/lib/photo-src";
import { withLang } from "@/lib/seo";
import { useEffect } from "react";
import { CollapseIcon, GlassPage, PhotoTile } from "@/components/ArchiveParts";
import { originOf, useLightbox } from "@/components/Lightbox";
import { ensureCategories, getCategory } from "@/content/categories";
import { getPublishedShoot } from "@/lib/portfolio.functions";
import { usePhotoAlt } from "@/lib/alt";
import { FRAMES, useCategoryTitle, useI18n } from "@/lib/i18n";

/** One shoot from the Archive, unfolded on its own full-screen glass page. */
export const Route = createFileRoute("/gallery/$category_/$shoot")({
  loader: async ({ params }) => {
    await ensureCategories();
    const c = getCategory(params.category);
    if (!c) throw notFound();
    const s = await getPublishedShoot({ data: { id: params.shoot } });
    if (!s || (s.category !== c.slug && !(s.alsoIn ?? []).includes(c.slug))) throw notFound();
    return { slug: c.slug, shoot: { id: s.id, title: s.title, photos: s.images, cover: s.cover.sm ?? s.cover.src, location: s.location, year: s.year } };
  },
  head: (ctx) => {
    const d = ctx.loaderData;
    const c = d ? getCategory(d.slug) : undefined;
    const title = d ? `${d.shoot.title} — Gor Arsakjan` : "Gor Arsakjan";
    const where = [d?.shoot.location, d?.shoot.year].filter(Boolean).join(", ");
    const desc = d ? `${d.shoot.title}${c ? ` — ${c.title.toLowerCase()}` : ""} photoshoot by Gor Arsakjan${where ? `, ${where}` : " in Tallinn, Estonia"}. ${d.shoot.photos.length} frames.` : "";
    const head = withLang(ctx, { meta: [{ title }, { property: "og:title", content: title }, ...(desc ? [{ name: "description", content: desc }, { property: "og:description", content: desc }] : [])] }, d?.shoot.cover ? { image: d.shoot.cover } : {});
    // Breadcrumb trail for search results: Home › Archive · category › shoot.
    const crumbs = d && c ? {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Gor Arsakjan", item: "https://www.thegodnamed.ee/" },
        { "@type": "ListItem", position: 2, name: c.title, item: `https://www.thegodnamed.ee/gallery/${c.slug}` },
        { "@type": "ListItem", position: 3, name: d.shoot.title, item: `https://www.thegodnamed.ee/gallery/${c.slug}/${d.shoot.id}` },
      ],
    } : null;
    return crumbs ? { ...head, scripts: [{ type: "application/ld+json", children: JSON.stringify(crumbs) }] } : head;
  },
  component: Shoot,
});

function Shoot() {
  const { slug, shoot } = Route.useLoaderData();
  const c = getCategory(slug)!;
  const title = useCategoryTitle();
  const { t, p } = useI18n();
  const navigate = useNavigate();
  const { open } = useLightbox();
  const photoAlt = usePhotoAlt();
  const alt = photoAlt(slug, shoot.title);
  const items = shoot.photos.map((ph) => ({ src: viewSrc(ph), w: ph.w, h: ph.h, alt }));
  const n = shoot.photos.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[role="dialog"]')) void navigate({ to: "/gallery/$category", params: { category: slug } });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate, slug]);

  const header = (
    <div className="flex items-start justify-between gap-3 px-4 pb-4 pt-4 md:px-8 md:pb-6 md:pt-6">
      <div className="min-w-0">
        <Link to="/gallery/$category" params={{ category: slug }} className="link-u hit meta inline-flex items-center gap-2 py-1 text-[0.6875rem] text-paper/80 hover:text-paper">
          <span aria-hidden>←</span>{t("ar.title")} · {title(c.slug, c.title)}
        </Link>
        <h1 className="display mt-3 truncate text-3xl leading-none md:text-5xl">{shoot.title}</h1>
        <p className="meta mt-2 text-[0.6875rem] text-paper/50">{[shoot.location, shoot.year, `${String(n).padStart(2, "0")} ${p(n, FRAMES)}`].filter(Boolean).join(" · ")}</p>
      </div>
      <Link to="/" hash="disciplines" aria-label={t("ar.back")} title={t("ar.back")} className="hit inline-flex size-9 shrink-0 items-center justify-center text-paper/75 transition-colors hover:text-paper">
        <CollapseIcon />
      </Link>
    </div>
  );

  return (
    <GlassPage cover={shoot.cover} header={header}>
      <section className="px-4 pb-16 pt-4 md:px-8 md:pt-8">
        <div className="columns-2 gap-2 md:columns-3 md:gap-3 xl:columns-4">
          {shoot.photos.map((ph, i) => (
            <PhotoTile key={`${ph.src}-${i}`} ph={ph} i={i} label={t("ar.open")} alt={i === 0 ? alt : `${alt} (${i + 1})`} onOpen={(el) => open(items, i, shoot.title, { origin: originOf(el) })} />
          ))}
        </div>
      </section>
    </GlassPage>
  );
}
