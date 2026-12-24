import type { GalleryPhoto, VideoItem } from "./types";
import { automotive, commercial, couples, portraits, videos } from "./media";

export type Category = {
  slug: string;
  title: string;
  description: string;
  photos: GalleryPhoto[];
  videos: VideoItem[];
  /** Set when the discipline lives on another site: the row links out instead of opening an in-app gallery. */
  external?: string;
  /** Saved as hidden in the studio: kept for the studio, left off the website. */
  hidden?: boolean;
};

const cat = (slug: string, title: string, photos: GalleryPhoto[], v: VideoItem[] = []): Category => ({
  slug,
  title,
  description: `${title === "Video" ? "Video work" : `${title} photography`} by Gor Arsakjan, Tallinn.`,
  photos,
  videos: v,
});

/** One category as saved in the studio ("Categories" tab). Titles in ET/RU are optional (empty = English). */
export type SiteCategory = { slug: string; title: string; et?: string; ru?: string; hidden?: boolean; external?: string; description?: string };

/** The built-in list, used until categories are saved in the studio. Order drives the Disciplines list. */
const builtIn: Category[] = [
  cat("portraits", "Portraits", portraits),
  cat("couples", "Couples", couples),
  cat("commercial", "Commercial", commercial),
  cat("automotive", "Automotive", automotive),
  cat("video", "Video", [], videos),
  // Real estate is presented on its own site, so the row links straight out.
  { ...cat("real-estate", "Real estate", []), external: "https://www.horastudios.ee/" },
];
const TITLES: Record<string, { et: string; ru: string }> = {
  portraits: { et: "Portreed", ru: "Портреты" }, couples: { et: "Paarid", ru: "Пары" }, commercial: { et: "Reklaam", ru: "Коммерция" },
  automotive: { et: "Autod", ru: "Авто" }, video: { et: "Video", ru: "Видео" }, "real-estate": { et: "Kinnisvara", ru: "Недвижимость" },
};
export const DEFAULT_SITE_CATEGORIES: SiteCategory[] = builtIn.map((c) => ({ slug: c.slug, title: c.title, ...TITLES[c.slug], ...(c.external ? { external: c.external } : {}) }));

/** Titles per language for every category (built-in and new ones), read by useCategoryTitle. */
export let categoryTitles: Record<string, { en: string; et?: string; ru?: string }> = {};
/** Every category, hidden ones included (the studio's lists). */
export let allCategories: Category[] = builtIn;
/** Categories shown on the website. */
export let categories: Category[] = builtIn;
/** Disciplines with a gallery inside this site — drives the $category route and previous/next navigation. */
export let internalCategories: Category[] = builtIn.filter((c) => !c.external);
/** Photo categories (no video, no external link): what a photoshoot can belong to. */
export let photoCategories: Category[] = internalCategories.filter((c) => c.videos.length === 0 && c.slug !== "video");

/** Swaps in the categories saved in the studio (null = built-in). The list is the same for every visitor. */
export function applySiteCategories(list: SiteCategory[] | null | undefined) {
  const rows = Array.isArray(list) && list.length ? list : DEFAULT_SITE_CATEGORIES;
  allCategories = rows.filter((r) => r && r.slug && r.title).map((r) => {
    const known = builtIn.find((c) => c.slug === r.slug);
    const base = known ?? cat(r.slug, r.title, []);
    const baseWithoutExternal = { ...base };
    delete baseWithoutExternal.external;
    return { ...baseWithoutExternal, title: r.title, description: r.description || base.description.replace(known?.title ?? r.title, r.title), ...(r.external ? { external: r.external } : {}), hidden: !!r.hidden };
  });
  categoryTitles = Object.fromEntries(rows.map((r) => [r.slug, { en: r.title, ...(r.et ? { et: r.et } : {}), ...(r.ru ? { ru: r.ru } : {}) }]));
  categories = allCategories.filter((c) => !c.hidden);
  internalCategories = categories.filter((c) => !c.external);
  photoCategories = allCategories.filter((c) => !c.external && c.videos.length === 0 && c.slug !== "video");
}
applySiteCategories(null);

let loaded: { at: number; p: Promise<void> } | null = null;
/** Loads the saved categories once (again after a minute), for loaders that run before the page. */
export function ensureCategories(): Promise<void> {
  if (loaded && Date.now() - loaded.at < 60_000) return loaded.p;
  const p = import("@/lib/portfolio.functions").then((m) => m.getSiteCategories()).then(applySiteCategories).catch(() => {});
  loaded = { at: Date.now(), p };
  return p;
}

export const getCategory = (slug: string) => internalCategories.find((c) => c.slug === slug);
