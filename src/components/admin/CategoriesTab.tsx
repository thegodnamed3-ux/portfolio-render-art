import { useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { allCategories, applySiteCategories, categoryTitles, type SiteCategory } from "@/content/categories";
import { cn } from "@/lib/utils";

const btn = "meta inline-flex items-center justify-center gap-2 rounded-full border border-border px-4 py-2 text-paper/85 transition-colors hover:border-paper/60 hover:text-paper disabled:opacity-40";
const btnPrimary = "meta inline-flex items-center justify-center gap-2 rounded-full bg-paper px-4 py-2 text-ink transition-opacity hover:opacity-90 disabled:opacity-40";
const field = "w-full rounded-full border border-border bg-transparent px-4 py-2 text-sm text-paper outline-none focus:border-paper/60";
/** Addresses the site already uses: a category cannot take them. */
const RESERVED = new Set(["admin", "auth", "gallery", "links", "privacy", "g", "c", "api", "lab", "sitemap", "robots"]);
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

type Row = SiteCategory & { fresh?: boolean };

/**
 * Studio → Categories: the disciplines on the website (menu, homepage list, category pages, archive).
 * Order, titles in EN/ET/RU, hidden, or an external link instead of a gallery. Saved in site_settings.categories.
 */
export function CategoriesTab({ shoots }: { shoots: { category: string }[] }) {
  const [rows, setRows] = useState<Row[]>(() => allCategories.map((c) => ({ slug: c.slug, title: c.title, et: categoryTitles[c.slug]?.et ?? "", ru: categoryTitles[c.slug]?.ru ?? "", hidden: !!c.hidden, external: c.external ?? "" })));
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const count = useMemo(() => { const m = new Map<string, number>(); shoots.forEach((s) => m.set(s.category, (m.get(s.category) ?? 0) + 1)); return m; }, [shoots]);

  const edit = (i: number, patch: Partial<Row>) => { setRows((r) => r.map((x, k) => (k === i ? { ...x, ...patch, ...(x.fresh && patch.title !== undefined ? { slug: slugify(patch.title) } : {}) } : x))); setDirty(true); };
  const move = (i: number, d: -1 | 1) => { setRows((r) => { const n = [...r]; const j = i + d; if (j < 0 || j >= n.length) return r; [n[i], n[j]] = [n[j]!, n[i]!]; return n; }); setDirty(true); };
  const remove = (i: number) => { setRows((r) => r.filter((_, k) => k !== i)); setDirty(true); };

  const save = async () => {
    const clean = rows.map((r) => ({ slug: r.slug.trim(), title: r.title.trim(), ...(r.et?.trim() ? { et: r.et.trim() } : {}), ...(r.ru?.trim() ? { ru: r.ru.trim() } : {}), ...(r.hidden ? { hidden: true } : {}), ...(r.external?.trim() ? { external: r.external.trim() } : {}) }));
    const bad = clean.find((r) => !r.title || !/^[a-z0-9][a-z0-9-]*$/.test(r.slug));
    if (bad) { toast.error("Every category needs an English title (letters or numbers)."); return; }
    const dupe = clean.find((r, i) => clean.findIndex((x) => x.slug === r.slug) !== i);
    if (dupe) { toast.error(`Two categories use the address “/${dupe.slug}”. Change one title.`); return; }
    const taken = clean.find((r) => RESERVED.has(r.slug));
    if (taken) { toast.error(`“/${taken.slug}” is already used by the site. Pick another title.`); return; }
    if (clean.some((r) => r.external && !/^https?:\/\//.test(r.external))) { toast.error("An external link must start with https://"); return; }
    setBusy(true);
    const { error } = await supabase.from("site_settings").update({ categories: clean } as never).eq("id", 1);
    setBusy(false);
    if (error) { toast.error(/categories/i.test(error.message) ? "Apply migration 0035_site_categories in Lovable first." : error.message); return; }
    applySiteCategories(clean);
    setRows(clean.map((r) => ({ ...r, et: r.et ?? "", ru: r.ru ?? "", external: r.external ?? "" })));
    setDirty(false);
    toast.success("Categories saved — the website shows them right away");
  };

  return (
    <section className="max-w-4xl space-y-6">
      <div>
        <h2 className="display text-3xl text-paper">Categories</h2>
        <p className="meta mt-2 text-muted-foreground">The disciplines on the website: menu, homepage list, category pages and the archive. The order here is the order on the site. Titles in Estonian and Russian are optional (empty = English).</p>
      </div>
      <ul className="space-y-3">
        {rows.map((r, i) => {
          const n = count.get(r.slug) ?? 0;
          return (
            <li key={r.fresh ? `new-${i}` : r.slug} className={cn("rounded-2xl border border-border p-4", r.hidden && "opacity-60")}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="meta w-6 text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                <button className={btn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                <button className={btn} disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
                <span className="meta text-muted-foreground">/{r.slug || "…"} · {n} photoshoot{n === 1 ? "" : "s"}</span>
                <label className="meta ml-auto inline-flex items-center gap-2 text-paper/80"><input type="checkbox" checked={!!r.hidden} onChange={(e) => edit(i, { hidden: e.target.checked })} />Hidden</label>
                <button className={cn(btn, "text-destructive hover:border-destructive")} disabled={n > 0} title={n > 0 ? "Move or delete its photoshoots first" : "Delete this category"} onClick={() => remove(i)}>Delete</button>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <input className={field} value={r.title} onChange={(e) => edit(i, { title: e.target.value })} placeholder="Title (English)" aria-label="English title" />
                <input className={field} value={r.et ?? ""} onChange={(e) => edit(i, { et: e.target.value })} placeholder="Eesti keeles" aria-label="Estonian title" />
                <input className={field} value={r.ru ?? ""} onChange={(e) => edit(i, { ru: e.target.value })} placeholder="По-русски" aria-label="Russian title" />
              </div>
              <input className={cn(field, "mt-2")} value={r.external ?? ""} onChange={(e) => edit(i, { external: e.target.value })} placeholder="Optional: link to another site instead of a gallery (https://…)" aria-label="External link" />
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={() => { setRows((r) => [...r, { slug: "", title: "", et: "", ru: "", external: "", fresh: true }]); setDirty(true); }}>+ Add category</button>
        <button className={btnPrimary} disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : "Save categories"}</button>
      </div>
      <p className="meta text-muted-foreground">An address (/portraits) is made from the English title when a category is created and stays the same afterwards, so links keep working. A category with photoshoots can be hidden but not deleted.</p>
    </section>
  );
}
