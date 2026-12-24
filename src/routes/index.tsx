import { useState, type CSSProperties } from "react";
import { withLang } from "@/lib/seo";
import { motion, useReducedMotion } from "framer-motion";
import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Frame } from "@/components/Frame";
import { cn } from "@/lib/utils";
import { usePortfolio } from "@/components/PortfolioOverlay";
import { ContactSection } from "@/components/ContactSection";
import { useLightbox } from "@/components/Lightbox";
import { SiteNav } from "@/components/SiteNav";
import { categories } from "@/content/categories";
import type { Category } from "@/content/categories";
import { photos } from "@/lib/photos";
import { getHomeMedia, type HomeImage } from "@/lib/portfolio.functions";
import { defaultHero, defaultAbout, defaultWork, defaultWorkColumns, type WorkItem } from "@/content/home";
import { WorkGrid } from "@/components/WorkGrid";
import { Spotlight } from "@/components/Spotlight";
import { useFadeIn } from "@/components/Frame";
import { useCategoryTitle, useI18n } from "@/lib/i18n";
import { HeroSlideshow, slidesFor } from "@/components/HeroSlideshow";
import { getApprovedReviews, type PublicReview } from "@/lib/reviews.functions";
import { contact } from "@/content/contact";

export const Route = createFileRoute("/")({
  head: (ctx) => { const loaderData = ctx.loaderData; return withLang(ctx, {
    meta: [
      { title: "Photographer in Tallinn — portraits, couples & commercial | Gor Arsakjan" },
      { name: "description", content: "Gor Arsakjan — photographer and videographer in Tallinn. Portraits, couples, commercial, automotive and real estate shoots across Estonia." },
      { property: "og:title", content: "Photographer in Tallinn — portraits, couples & commercial | Gor Arsakjan" },
      { property: "og:description", content: "Gor Arsakjan — photographer and videographer in Tallinn. Portraits, couples, commercial, automotive and real estate shoots across Estonia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      // Link previews show the Gor Arsakjan logo on dark, not a photo.
      { property: "og:image", content: "https://www.thegodnamed.ee/brand/og.jpg?v=7" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Gor Arsakjan" },
      { name: "twitter:image", content: "https://www.thegodnamed.ee/brand/og.jpg?v=7" },
    ],
    // What Google reads about the business: who, where, how to reach, and the approved reviews.
    scripts: [{ type: "application/ld+json", children: JSON.stringify(businessSchema(loaderData?.hero?.[0]?.src ?? photos[10]!.src, loaderData?.reviews ?? [])) }],
    // Start fetching the first hero frame before the bundle runs.
    links: [
      { rel: "preload", as: "image", href: slidesFor(loaderData?.hero ?? defaultHero, false)[0]?.src ?? photos[10]!.src, media: "(min-width: 768px)", fetchPriority: "high" } as never,
      { rel: "preload", as: "image", href: slidesFor(loaderData?.hero ?? defaultHero, true)[0]?.src ?? photos[10]!.src, media: "(max-width: 767px)", fetchPriority: "high" } as never,
    ],
  }); },
  loader: async () => {
    const [home, reviews] = await Promise.all([getHomeMedia(), getApprovedReviews().catch(() => [] as PublicReview[])]);
    return { ...home, reviews };
  },
  component: Index,
});

/** schema.org description of the studio for search engines (rich results, knowledge panel). */
function businessSchema(image: string, reviews: PublicReview[]) {
  const rated = reviews.filter((r) => typeof r.rating === "number" && r.rating > 0);
  const avg = rated.length ? rated.reduce((a, r) => a + (r.rating ?? 0), 0) / rated.length : 0;
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": "https://www.thegodnamed.ee/#business",
    name: "Gor Arsakjan",
    alternateName: "Gor Arsakjan Photography",
    description: "Photographer and videographer in Tallinn: portraits, couples, commercial, automotive, video and real estate.",
    url: "https://www.thegodnamed.ee/",
    image,
    telephone: "+372 5800 0729",
    priceRange: "€€",
    address: { "@type": "PostalAddress", addressLocality: "Tallinn", addressCountry: "EE" },
    areaServed: { "@type": "Country", name: "Estonia" },
    founder: { "@type": "Person", name: "Gor Arsakjan", jobTitle: "Photographer" },
    knowsLanguage: ["en", "et", "ru"],
    sameAs: [contact.instagram, contact.behance, contact.telegram].filter(Boolean),
    ...(rated.length
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: rated.length, bestRating: 5, worstRating: 1 },
          review: rated.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.name },
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
            reviewBody: r.body.slice(0, 500),
          })),
        }
      : {}),
  };
}

const p = (n: number) => photos[n - 1]!;
const num = (n: number) => String(n).padStart(2, "0");


function Hero({ slides }: { slides: HomeImage[] }) {
  // The slide arrows are rendered into the headline row, so they share its bottom edge.
  const [arrows, setArrows] = useState<HTMLDivElement | null>(null);
  const { t } = useI18n();
  return (
    <section id="top" className="relative min-h-[100svh] overflow-hidden">
      <HeroSlideshow slides={slides} controlsContainer={arrows} />
      <div className="absolute inset-x-0 bottom-0 h-4/5 bg-gradient-to-t from-background via-background/60 to-transparent md:h-3/4 md:via-background/50" />
      <div className="pointer-events-none relative flex min-h-[100svh] flex-col justify-end px-5 pb-5 md:px-10 md:pb-8">
        <div className="flex items-end justify-between gap-4">
          <h1 className="display text-[clamp(2.5rem,10vw,5.25rem)] leading-[0.92] text-paper">
            {/* Each line rises out of its own mask, like a title card. */}
            {/* The first line sits a little higher than the mask alone would put it, for more air between the lines. */}
            <span className="line-mask" style={{ marginBottom: "-0.02em" }}>
              <span className="line-up" style={{ animationDelay: "0.2s" }}>{t("hero.l1")}</span>
            </span>
            <span className="line-mask">
              <span className="line-up md:pl-[0.6em]" style={{ animationDelay: "0.36s" }}>
                {t("hero.l2a") && <>{t("hero.l2a")} </>}<em>{t("hero.l2b")}</em>
              </span>
            </span>
          </h1>
          <div ref={setArrows} className="pointer-events-auto relative z-10 shrink-0" style={{ width: "5.5rem" }} />
        </div>
        {/* Place on the left, tagline in the middle (desktop); the social panel takes the right end. */}
        <div className="meta mt-5 flex items-center justify-between gap-4 border-t border-paper/25 pt-4 leading-none text-paper/70 md:mt-8">
          <span data-rail-anchor className="leading-none">{t("hero.place")}</span>
          <span className="hidden leading-none md:inline">{t("hero.tag")}</span>
          {/* Right end is left free: the social panel (fixed, bottom right) sits here on the first screen. */}
          <span aria-hidden className="w-36 md:w-44" />
        </div>
      </div>
    </section>
  );
}

function Work({ items, columns, mobileColumns, spotlight }: { items: WorkItem[]; columns: number; mobileColumns: number; spotlight: WorkItem[] }) {
  const { t } = useI18n();
  // Both emptied in the studio: the whole block goes away.
  if (!items.length && !spotlight.length) return null;
  return (
    <section id="work" className="px-5 pb-20 pt-24 md:px-10 md:pb-32 md:pt-36">
      <div className="mb-10 grid gap-6 md:mb-16 md:grid-cols-12">
        <h2 className="display text-[2.4375rem] leading-none md:col-span-4 md:text-[3.8125rem]"><span className="meta mb-2 block text-muted-foreground">01 —</span>{t("work.title")}</h2>
        <p className="display text-[1.9375rem] md:col-span-8 md:text-[3.0625rem]">
          {t("work.lead1")} <em className="text-muted-foreground">{t("work.lead2")}</em>
        </p>
      </div>
      {spotlight.length > 0 && <div className={items.length ? "mb-16 md:mb-28" : ""}><Spotlight items={spotlight} /></div>}
      {items.length > 0 && <WorkGrid items={items} columns={columns} mobileColumns={mobileColumns} />}
    </section>
  );
}

function DisciplineRow({ c, n }: { c: Category; n: string }) {
  const title = useCategoryTitle()(c.slug, c.title);
  const inner = (
    <>
      <span className="flex items-center gap-3 md:gap-5">
        <span className="display text-[1.9375rem] transition-transform duration-300 group-hover:translate-x-2 group-hover:italic md:text-[3.0625rem]">
          {title}
        </span>
        {c.external && (
          <ArrowUpRight
            strokeWidth={1.25}
            aria-hidden
            className="size-4 shrink-0 text-ink-muted transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 md:size-7"
          />
        )}
      </span>
      <span className="meta text-ink-muted">{n}</span>
    </>
  );
  const { openPortfolio } = usePortfolio();
  const cls = "group flex items-baseline justify-between py-5 md:py-7";

  return c.external ? (
    <a
      href={c.external}
      target="_blank"
      rel="noopener noreferrer"
      className={cls}
      aria-label={`${title} ↗`}
    >
      {inner}
    </a>
  ) : (
    <a href={`/${c.slug}`} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); openPortfolio(c.slug); }} className={cls}>
      {inner}
    </a>
  );
}

function Index_Disciplines() {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  return (
    <section id="disciplines" data-nav-light className="scroll-mt-0 overflow-x-clip bg-paper px-5 py-14 text-ink md:px-10 md:pb-20 md:pt-32">
      <div className="grid gap-10 md:grid-cols-12">
        <h2 className="display text-[2.4375rem] leading-none md:col-span-4 md:text-[3.8125rem]"><span className="meta mb-2 block text-ink/45">02 —</span>{t("disciplines.title")}</h2>
        {/* Rows slide in from the right, one after another. */}
        <motion.ol
          className="md:col-span-8"
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, amount: 0.25 }}
          variants={{ hidden: {}, shown: { transition: { staggerChildren: reduce ? 0 : 0.11 } } }}
        >
          {categories.map((c, i) => (
            <motion.li
              key={c.slug}
              className="border-t border-ink/15 last:border-b"
              variants={{ hidden: { opacity: 0, x: 80 }, shown: { opacity: 1, x: 0 } }}
              transition={reduce ? { duration: 0 } : { duration: 1.1, ease: [0.16, 0.8, 0.1, 1] }}
            >
              <DisciplineRow c={c} n={num(i + 1)} />
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </section>
  );
}

/** Framed crop from the studio (desktop and phone separately) as CSS variables; old photos fall back to their focal point. */
function aboutFrameVars(image: HomeImage) {
  const [px, py] = (image.pos ?? "50% 50%").split(" ").map((v) => parseFloat(v));
  const base = { x: Number.isFinite(px) ? px! : 50, y: Number.isFinite(py) ? py! : 50, z: 1 };
  const d = image.crop?.d ?? base, m = image.crop?.m ?? base;
  return { "--pd": `${d.x}% ${d.y}%`, "--zd": String(d.z), "--pm": `${m.x}% ${m.y}%`, "--zm": String(m.z) } as CSSProperties;
}

function About({ image }: { image: HomeImage }) {
  const { t } = useI18n();
  const fade = useFadeIn();
  return (
    <section id="about" className="relative isolate flex min-h-[68svh] flex-col justify-between overflow-hidden px-5 py-14 md:min-h-[70vh] md:px-10 md:py-20">
      <img
        ref={fade.ref}
        onLoad={fade.onLoad}
        onError={fade.onError}
        data-fade=""
        src={image.src}
        alt="Portrait of Gor Arsakjan"
        loading="lazy"
        decoding="async"
        className={`absolute inset-0 -z-10 h-full w-full max-w-none object-cover transition-opacity duration-700 ease-out [object-position:var(--pm)] [transform:scale(var(--zm))] [transform-origin:var(--pm)] md:[object-position:var(--pd)] md:[transform:scale(var(--zd))] md:[transform-origin:var(--pd)] ${fade.loaded ? "opacity-100" : "opacity-0"}`}
        style={aboutFrameVars(image)}
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-background/95 via-background/45 to-background/50" />
      <h2 className="display text-[2.4375rem] leading-none text-paper md:text-[3.8125rem]"><span className="meta mb-2 block text-paper/55">03 —</span>{t("about.title")}</h2>
      <div className="grid gap-8 md:grid-cols-[1fr_minmax(0,34rem)] md:items-end md:gap-16">
        <div>
          <p className="display text-[1.9375rem] text-paper md:text-[3.0625rem]">Gor Arsakjan.</p>
          <p className="meta mt-5 text-paper/75">{t("about.role")}</p>
        </div>
        <div className="max-w-md space-y-4 md:max-w-[34rem] text-base leading-relaxed text-paper/85 md:text-[1.0625rem]">
          <p>{t("about.p1")}</p>
          <p className="text-paper/65">{t("about.p2")}</p>
        </div>
      </div>
    </section>
  );
}


function Index() {
  const { hero, about, work, columns, columnsMobile, spotlight } = Route.useLoaderData();
  return (
    <main>
      <SiteNav />
      <Hero slides={hero ?? defaultHero} />
      <Work items={work ?? defaultWork} columns={columns ?? defaultWorkColumns} mobileColumns={columnsMobile ?? 2} spotlight={spotlight ?? []} />
      <Index_Disciplines />
      <About image={about ?? defaultAbout} />
      <ContactSection id="contact" />
    </main>
  );
}
