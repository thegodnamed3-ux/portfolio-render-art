import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { copyWfolioLogo, findWfolioLogos, type LogoCandidate } from "@/lib/wfolio-logo.functions";

const panel = "rounded-3xl border border-border/60 bg-card/30 p-5";
const btn = "rounded-full border border-paper/20 px-4 py-2 text-sm text-paper/85 transition-colors hover:border-paper/50 disabled:opacity-50";

/** Settings → "Logo from Wfolio": find the old site's logo and download it at its largest size. */
export function WfolioLogoPanel() {
  const find = useServerFn(findWfolioLogos);
  const copy = useServerFn(copyWfolioLogo);
  const [items, setItems] = useState<LogoCandidate[] | null>(null);
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const search = async () => {
    setBusy("search"); setError(null);
    try { const r = await find(); setItems(r.candidates); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(null); }
  };

  const download = async (c: LogoCandidate) => {
    setBusy(c.url); setError(null);
    try {
      const r = await copy({ data: { url: c.url } });
      const blob = await (await fetch(r.url)).blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `thegodnamed-logo.${r.path.split(".").pop()}`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(null); }
  };

  return (
    <div className={panel}>
      <p className="meta mb-2 text-muted-foreground">Logo from Wfolio</p>
      <p className="mb-4 text-sm text-paper/75">Finds the logo on the old Wfolio site (thegodnamed.wfolio.pro) and downloads it at the largest size Wfolio keeps. Works while the Wfolio site is still online.</p>
      <button className={btn} disabled={!!busy} onClick={search}>{busy === "search" ? "Looking…" : items ? "Look again" : "Find logo on Wfolio"}</button>
      {items && !items.length && <p className="mt-3 text-sm text-muted-foreground">No logo image found on the Wfolio page — the logo there may be text, not a picture.</p>}
      {items && items.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {items.map((c) => (
            <li key={c.url} className="flex items-center gap-3 rounded-2xl border border-paper/10 p-3">
              <div className="grid h-16 w-28 shrink-0 place-items-center rounded-lg bg-[repeating-conic-gradient(#444_0_25%,#333_0_50%)] bg-[length:12px_12px]">
                <img src={c.url} alt="" className="max-h-14 max-w-24 object-contain" onLoad={(e) => { const i = e.currentTarget; setSizes((s) => ({ ...s, [c.url]: `${i.naturalWidth}×${i.naturalHeight}px` })); }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-paper/85">{c.why}</p>
                <p className="text-xs text-muted-foreground">{sizes[c.url] ?? "…"}</p>
              </div>
              <button className={btn} disabled={!!busy} onClick={() => download(c)}>{busy === c.url ? "…" : "Download"}</button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
    </div>
  );
}
