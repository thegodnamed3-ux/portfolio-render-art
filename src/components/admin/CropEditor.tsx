import { useEffect, useRef, useState } from "react";
import type { CropFrame, HomeImage } from "@/lib/portfolio.functions";
import { cn } from "@/lib/utils";

/** Screen shapes of the About section (width / height): wide on desktop, tall on phones. */
export const ABOUT_ASPECT = { d: 2.2, m: 0.68 } as const;

/** CSS that shows a framed crop with object-fit: cover (same maths in the studio preview and on the site). */
export const cropStyle = (f: CropFrame) => ({
  objectPosition: `${f.x}% ${f.y}%`,
  transform: f.z > 1 ? `scale(${f.z})` : undefined,
  transformOrigin: `${f.x}% ${f.y}%`,
});

/** Frame from an old focal point ("x% y%"), so photos without a crop keep their look. */
export const frameFromPos = (pos?: string): CropFrame => {
  const [x, y] = (pos ?? "50% 50%").split(" ").map((v) => parseFloat(v));
  return { x: Number.isFinite(x) ? x! : 50, y: Number.isFinite(y) ? y! : 50, z: 1 };
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Drag a frame over the photo to choose what the About section shows; the corner handle or the
 * slider changes its size. Desktop and phone have their own frame because the section is wide on
 * one and tall on the other.
 *
 * Maths: at zoom 1 the frame is the largest box of the screen's shape that fits the photo
 * (fw0 × fh0, as fractions of the photo). Zoom z shrinks it to fw0/z × fh0/z. For object-fit:
 * cover with object-position p and scale(z) around p, the visible box starts at p·(1 − fw), so
 * p = left / (1 − fw).
 */
export function CropEditor({ img, onChange }: { img: HomeImage; onChange: (crop: NonNullable<HomeImage["crop"]>) => void }) {
  const [screen, setScreen] = useState<"d" | "m">("d");
  const [ratio, setRatio] = useState(img.w && img.h ? img.w / img.h : 0);
  useEffect(() => { setRatio(img.w && img.h ? img.w / img.h : 0); }, [img.src, img.w, img.h]);
  const box = useRef<HTMLDivElement>(null);

  const crop = img.crop ?? {};
  const frame = crop[screen] ?? frameFromPos(img.pos);
  const A = ABOUT_ASPECT[screen];
  const I = ratio || 1;
  const fw0 = A > I ? 1 : A / I;
  const fh0 = A > I ? I / A : 1;
  const fw = fw0 / frame.z, fh = fh0 / frame.z;
  const left = (frame.x / 100) * (1 - fw), top = (frame.y / 100) * (1 - fh);

  const set = (f: CropFrame) => onChange({ ...crop, [screen]: { x: Math.round(f.x * 10) / 10, y: Math.round(f.y * 10) / 10, z: Math.round(f.z * 100) / 100 } });
  const fromBox = (l: number, t: number, z: number) => {
    const w = fw0 / z, h = fh0 / z;
    set({ x: w >= 0.999 ? 50 : (clamp(l, 0, 1 - w) / (1 - w)) * 100, y: h >= 0.999 ? 50 : (clamp(t, 0, 1 - h) / (1 - h)) * 100, z });
  };

  // Moving: keep the grab offset; resizing (corner): the top-left corner stays put.
  const drag = (e: React.PointerEvent, mode: "move" | "size") => {
    e.preventDefault();
    e.stopPropagation();
    const r = box.current!.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY, l0 = left, t0 = top, w0 = fw;
    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - sx) / r.width, dy = (ev.clientY - sy) / r.height;
      if (mode === "move") fromBox(l0 + dx, t0 + dy, frame.z);
      else {
        const w = clamp(w0 + Math.max(dx, (dy * fw0) / fh0), fw0 / 4, Math.min(fw0, 1 - l0 + 0.0001));
        const z = clamp(fw0 / w, 1, 4);
        fromBox(l0, t0, z);
      }
    };
    const onUp = () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-1">
        {(["d", "m"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setScreen(k)} className={cn("meta rounded-full px-3 py-1.5 text-[0.65rem]", screen === k ? "bg-paper text-ink" : "text-paper/60 hover:text-paper")}>
            {k === "d" ? "Desktop" : "Phone"}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <div ref={box} className="relative w-full max-w-sm touch-none select-none overflow-hidden rounded-lg">
          <img src={img.src} alt="" draggable={false} className="block w-full" onLoad={(e) => { if (!ratio) setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight); }} />
          <div
            onPointerDown={(e) => drag(e, "move")}
            className="absolute cursor-move rounded-[3px] border-2 border-paper shadow-[0_0_0_9999px_rgb(0_0_0/0.55)]"
            style={{ left: `${left * 100}%`, top: `${top * 100}%`, width: `${fw * 100}%`, height: `${fh * 100}%` }}
          >
            <span aria-hidden className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, i) => <span key={i} className="border border-paper/15" />)}
            </span>
            <span onPointerDown={(e) => drag(e, "size")} className="absolute -bottom-2 -right-2 size-4 cursor-nwse-resize rounded-full border-2 border-paper bg-ink" aria-label="Resize" />
          </div>
        </div>
        <div className="space-y-4">
          <label className="block">
            <span className="meta text-[0.6rem] text-muted-foreground">Zoom</span>
            <input type="range" min={1} max={4} step={0.01} value={frame.z} onChange={(e) => fromBox(left, top, Number(e.target.value))} className="block w-48" />
          </label>
          <figure>
            <div className="overflow-hidden rounded-md bg-charcoal" style={{ aspectRatio: String(A), width: screen === "d" ? 264 : 120 }}>
              <img src={img.src} alt="" className="h-full w-full object-cover" style={cropStyle(frame)} />
            </div>
            <figcaption className="meta mt-1 text-[0.55rem] text-muted-foreground">{screen === "d" ? "Desktop" : "Phone"} preview</figcaption>
          </figure>
          <button type="button" className="meta text-[0.6rem] text-muted-foreground underline-offset-4 hover:underline" onClick={() => set({ x: 50, y: 50, z: 1 })}>Reset frame</button>
        </div>
      </div>
    </div>
  );
}
