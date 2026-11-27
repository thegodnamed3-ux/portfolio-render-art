import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BACKUP_TABLES, backupFiles, backupTable, signBackupFiles } from "@/lib/backup.functions";
import { canStreamToDisk, formatBytes, runBackup, type BackupProgress, type BucketInfo } from "@/lib/backup-run";
import { cn } from "@/lib/utils";

const panel = "rounded-3xl border border-border/60 bg-card/30 p-5";
const LAST = "studio-last-backup";

/** Studio → Backup: one ZIP with every table and every stored file, kept on your own disk. */
export function BackupTab() {
  const listFiles = useServerFn(backupFiles);
  const table = useServerFn(backupTable);
  const sign = useServerFn(signBackupFiles);
  const [buckets, setBuckets] = useState<BucketInfo[] | null>(null);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<BackupProgress | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    try { setLast(localStorage.getItem(LAST)); } catch { /* ignore */ }
    listFiles()
      .then(({ buckets: b }) => { setBuckets(b); setChosen(new Set(b.map((x) => x.bucket))); })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [listFiles]);

  const picked = (buckets ?? []).filter((b) => chosen.has(b.bucket));
  const size = picked.reduce((n, b) => n + b.files.reduce((m, f) => m + f.size, 0), 0);
  const tooBigForMemory = !canStreamToDisk() && size > 1.5e9;

  const start = async () => {
    setBusy(true); setError(null); setNote(null);
    try {
      const res = await runBackup({ site: "thegodnamed", api: { table, sign }, tables: BACKUP_TABLES, buckets: picked, onProgress: setProgress });
      if (res) {
        const when = new Date().toISOString();
        try { localStorage.setItem(LAST, when); } catch { /* ignore */ }
        setLast(when);
        setNote(res.missing.length ? `Saved. ${res.missing.length} file(s) could not be downloaded — they are listed in README.txt inside the archive.` : "Saved. Keep the ZIP somewhere outside this computer too (a drive or cloud).");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false); setProgress(null);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div className={panel}>
        <p className="meta mb-2 text-muted-foreground">Backup</p>
        <h2 className="display text-3xl">Everything in one ZIP</h2>
        <p className="mt-3 text-sm leading-relaxed text-paper/75">
          All tables (shoots, homepage, reviews, requests, clients, galleries, statistics) as JSON and every stored photo exactly as uploaded.
          With this file and the code on GitHub the site can be moved to another host without Lovable. Make one about once a month.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">Last backup on this computer: {last ? new Date(last).toLocaleString() : "never"}</p>
      </div>

      <div className={panel}>
        <p className="meta mb-4 text-muted-foreground">What goes in</p>
        <p className="mb-3 text-sm text-paper/85">Database · {BACKUP_TABLES.length} tables — always included</p>
        {!buckets && !error && <p className="text-sm text-muted-foreground">Counting files…</p>}
        <ul className="space-y-2">
          {(buckets ?? []).map((b) => {
            const bytes = b.files.reduce((m, f) => m + f.size, 0);
            const on = chosen.has(b.bucket);
            return (
              <li key={b.bucket}>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-paper/[0.04]">
                  <input type="checkbox" checked={on} disabled={busy} onChange={() => setChosen((s) => { const n = new Set(s); if (on) n.delete(b.bucket); else n.add(b.bucket); return n; })} />
                  <span className="text-sm text-paper/90">{b.bucket}</span>
                  <span className="ml-auto text-sm tabular-nums text-muted-foreground">{b.files.length} files · {formatBytes(bytes)}</span>
                </label>
              </li>
            );
          })}
        </ul>
        {buckets && <p className="mt-4 text-sm text-paper/75">Selected: {formatBytes(size)}</p>}
        {tooBigForMemory && (
          <p className="mt-2 text-sm text-amber-300/90">This browser keeps the whole archive in memory. For this size open the studio in Chrome or Edge on a computer — they write straight to disk.</p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button onClick={start} disabled={busy || !buckets} className={cn("rounded-full bg-paper px-5 py-2.5 text-sm text-ink transition-opacity", (busy || !buckets) && "opacity-50")}>
            {busy ? "Making backup…" : "Download backup"}
          </button>
          {progress && (
            <span className="text-sm text-muted-foreground">
              {progress.step} · {progress.done}/{progress.total}
            </span>
          )}
        </div>
        {progress && progress.total > 0 && (
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-paper/10">
            <div className="h-full bg-paper/70 transition-[width]" style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} />
          </div>
        )}
        {note && <p className="mt-3 text-sm text-paper/85">{note}</p>}
        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      </div>
    </div>
  );
}
