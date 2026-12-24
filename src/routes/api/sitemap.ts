import { createFileRoute } from "@tanstack/react-router";
import { ensureCategories, internalCategories } from "@/content/categories";

/** Sitemap for Google: home, every discipline, its archive and every published photoshoot. */
export const Route = createFileRoute("/api/sitemap")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        await ensureCategories();
        const categories = internalCategories;
        const paths: { p: string; mod?: string }[] = ["", "privacy", ...categories.flatMap((c) => [c.slug, `gallery/${c.slug}`])].map((p) => ({ p }));
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data } = await supabaseAdmin.from("photoshoots").select("id, category, updated_at").eq("status", "published");
          const latest = new Map<string, string>();
          (data ?? []).forEach((s) => {
            if (!categories.some((c) => c.slug === s.category)) return;
            paths.push({ p: `gallery/${s.category}/${s.id}`, mod: s.updated_at });
            if (!latest.get(s.category) || s.updated_at > latest.get(s.category)!) latest.set(s.category, s.updated_at);
          });
          // An archive page changes whenever one of its shoots does.
          paths.forEach((x) => { const cat = x.p.startsWith("gallery/") && x.p.split("/").length === 2 ? x.p.split("/")[1]! : null; const m = cat ? latest.get(cat) : undefined; if (m) x.mod = m; });
        } catch { /* main pages only */ }
        // Every page is listed in English and Estonian, each pointing at its translations (hreflang), so Google can show the Estonian page to searches in Estonia.
        const loc = (p: string, l: string) => `${origin}/${p}${l === "en" ? "" : `${p.includes("?") ? "&" : "?"}lang=${l}`}`;
        const alts = (p: string) => ["en", "et", "ru"].map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${loc(p, l)}"/>`).join("") + `<xhtml:link rel="alternate" hreflang="x-default" href="${loc(p, "en")}"/>`;
        const urls = paths.flatMap((x) => ["en", "et"].map((l) => `<url><loc>${loc(x.p, l)}</loc>${x.mod ? `<lastmod>${x.mod.slice(0, 10)}</lastmod>` : ""}${alts(x.p)}</url>`));
        const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>`;
        return new Response(body, { headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
