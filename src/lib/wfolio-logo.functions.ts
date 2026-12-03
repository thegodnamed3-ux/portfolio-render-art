import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Studio → Settings → "Logo from Wfolio": finds the logo image(s) on the old Wfolio site and copies
 * the chosen one, untouched and at its largest available size, into our storage for download.
 */
const SITE = "https://thegodnamed.wfolio.pro";
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const abs = (u: string) => (u.startsWith("//") ? `https:${u}` : u.startsWith("/") ? `${SITE}${u}` : u);
const isImage = (u: string) => /\.(png|jpe?g|webp|svg|gif)(\?|$)/i.test(u) || /^https:\/\/i\.wfolio\.com\//i.test(u);

async function assertAdmin(ctx: { supabase: any; userId: string }) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (!data) throw new Error("Forbidden");
}

export type LogoCandidate = { url: string; why: string };

/** Images that look like the logo: anything with "logo" in its tag or its surroundings, largest srcset entry first. */
export const findWfolioLogos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ candidates: LogoCandidate[] }> => {
    await assertAdmin(context);
    const res = await fetch(`${SITE}/`);
    if (!res.ok) throw new Error(`Wfolio did not answer (${res.status})`);
    const html = await res.text();
    const out: LogoCandidate[] = [];
    const seen = new Set<string>();
    const push = (u: string, why: string) => { const a = abs(unescape(u.trim())); if (!a || seen.has(a) || !isImage(a)) return; seen.add(a); out.push({ url: a, why }); };
    const biggest = (srcset: string) => srcset.split(",").map((s) => s.trim().split(/\s+/)).sort((a, b) => parseFloat(b[1] ?? "1") - parseFloat(a[1] ?? "1"))[0]?.[0];

    // <img> tags mentioning "logo" (class, alt, id, src) or sitting right after an element that does.
    for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
      const tag = m[0];
      const before = html.slice(Math.max(0, m.index! - 400), m.index!);
      const near = /logo/i.test(tag) ? "logo image" : /class="[^"]*logo[^"]*"[^<]*(<[^>]*>[^<]*){0,3}$/i.test(before) ? "inside the logo block" : "";
      if (!near) continue;
      const set = /srcset="([^"]+)"/i.exec(tag)?.[1] ?? /data-srcset="([^"]+)"/i.exec(tag)?.[1];
      if (set) { const b = biggest(unescape(set)); if (b) push(b, `${near} (largest size)`); }
      const src = /\b(?:data-src|src)="([^"]+)"/i.exec(tag)?.[1];
      if (src) push(src, near);
    }
    // Logos set as backgrounds or in data attributes.
    for (const m of html.matchAll(/class="[^"]*logo[^"]*"[^>]*?(?:style="[^"]*url\((['"]?)([^)'"]+)\1\)|data-(?:src|bg|background)="([^"]+)")/gi)) push(m[2] ?? m[3] ?? "", "logo background");
    // Site icons as a last resort (often a small version of the logo).
    for (const m of html.matchAll(/<link\b[^>]*rel="(?:apple-touch-icon|icon|shortcut icon)"[^>]*href="([^"]+)"/gi)) push(m[1]!, "site icon");
    return { candidates: out.slice(0, 12) };
  });

/** Copies one candidate into storage (brand/…) and returns a link to download it. */
export const copyWfolioLogo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { url: string }) => ({ url: String(input.url) }))
  .handler(async ({ data, context }): Promise<{ url: string; path: string; type: string }> => {
    await assertAdmin(context);
    if (!/^https:\/\/([a-z0-9-]+\.)*wfolio\.(com|pro)\//i.test(data.url)) throw new Error("Not a Wfolio address");
    const res = await fetch(data.url);
    if (!res.ok) throw new Error(`Wfolio answered ${res.status}`);
    const type = res.headers.get("content-type") ?? "image/png";
    const ext = type.includes("svg") ? "svg" : type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = `brand/wfolio-logo-${Date.now()}.${ext}`;
    const up = await supabaseAdmin.storage.from("portfolio").upload(path, await res.arrayBuffer(), { contentType: type, cacheControl: "31536000" });
    if (up.error) throw new Error(up.error.message);
    const s = await supabaseAdmin.storage.from("portfolio").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    if (s.error) throw new Error(s.error.message);
    return { url: s.data.signedUrl, path, type };
  });
