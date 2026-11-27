import { ZipWriter } from "@/lib/zip";

/** What the studio passes in: the three server functions (already bound with useServerFn). */
export type BackupApi = {
  table: (a: { data: { table: string; from: number } }) => Promise<{ rows: Record<string, unknown>[]; more: boolean }>;
  sign: (a: { data: { bucket: string; paths: string[] } }) => Promise<{ urls: { path: string; url: string }[] }>;
};
export type BucketInfo = { bucket: string; files: { path: string; size: number }[] };
export type BackupProgress = { step: string; done: number; total: number };

type SavePicker = (o: { suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }) => Promise<{
  createWritable: () => Promise<{ write: (d: Uint8Array) => Promise<void>; close: () => Promise<void>; abort: () => Promise<void> }>;
}>;

export const canStreamToDisk = () => typeof window !== "undefined" && "showSaveFilePicker" in window;

export const formatBytes = (n: number) =>
  n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${(n / 1e6).toFixed(0)} MB` : n >= 1e3 ? `${(n / 1e3).toFixed(0)} KB` : `${n} B`;

/**
 * Builds backup-<site>-<date>.zip in the browser:
 *   database/<table>.json   every row of every table
 *   files/<bucket>/<path>   every stored file of the chosen buckets, untouched
 *   README.txt              what is inside and how to restore it
 * Straight to disk where the browser allows it (Chrome, Edge), otherwise in memory.
 * Returns false if the save dialog was dismissed.
 */
export async function runBackup(opts: {
  site: string;
  api: BackupApi;
  tables: readonly string[];
  buckets: BucketInfo[];
  onProgress: (p: BackupProgress) => void;
}) {
  const { site, api, tables, buckets, onProgress } = opts;
  const stamp = new Date().toISOString().slice(0, 10);
  const name = `backup-${site}-${stamp}.zip`;
  const picker = (window as unknown as { showSaveFilePicker?: SavePicker }).showSaveFilePicker;

  let write: (c: Uint8Array) => Promise<void>;
  let done: () => Promise<void>;
  let fail: () => Promise<void> = async () => {};
  if (picker) {
    let handle;
    try {
      handle = await picker({ suggestedName: name, types: [{ description: "ZIP archive", accept: { "application/zip": [".zip"] } }] });
    } catch {
      return false;
    }
    const out = await handle.createWritable();
    write = (c) => out.write(c);
    done = () => out.close();
    fail = () => out.abort().catch(() => {});
  } else {
    const parts: BlobPart[] = [];
    write = async (c) => { parts.push(c as BlobPart); };
    done = async () => {
      const url = URL.createObjectURL(new Blob(parts, { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 120_000);
    };
  }

  const enc = new TextEncoder();
  const fileTotal = buckets.reduce((n, b) => n + b.files.length, 0);
  const missing: string[] = [];
  try {
    const zip = new ZipWriter(write);
    const counts: string[] = [];
    for (let i = 0; i < tables.length; i++) {
      const table = tables[i]!;
      onProgress({ step: `Database: ${table}`, done: i, total: tables.length });
      const rows: Record<string, unknown>[] = [];
      for (let from = 0; ; from += 1000) {
        const page = await api.table({ data: { table, from } });
        rows.push(...page.rows);
        if (!page.more) break;
      }
      counts.push(`  ${table}: ${rows.length} rows`);
      await zip.add(`database/${table}.json`, enc.encode(JSON.stringify(rows, null, 1)), new Date(), true);
    }

    let n = 0;
    for (const b of buckets) {
      for (let i = 0; i < b.files.length; i += 100) {
        const chunk = b.files.slice(i, i + 100);
        const { urls } = await api.sign({ data: { bucket: b.bucket, paths: chunk.map((f) => f.path) } });
        const byPath = new Map(urls.map((u) => [u.path, u.url]));
        for (const f of chunk) {
          onProgress({ step: `Files: ${b.bucket}`, done: n, total: fileTotal });
          const url = byPath.get(f.path);
          let ok = false;
          if (url) {
            for (let attempt = 0; attempt < 3 && !ok; attempt++) {
              try {
                const res = await fetch(url);
                if (res.ok) { await zip.add(`files/${b.bucket}/${f.path}`, new Uint8Array(await res.arrayBuffer()), new Date(), true); ok = true; }
              } catch { /* retry */ }
            }
          }
          if (!ok) missing.push(`${b.bucket}/${f.path}`);
          n++;
        }
      }
    }
    onProgress({ step: "Finishing", done: fileTotal, total: fileTotal });

    const readme = [
      `Backup of ${site} — ${new Date().toISOString()}`,
      "",
      "database/<table>.json  every row of every table (Lovable Cloud / Supabase, schema public)",
      "files/<bucket>/<path>  every stored file, exactly as uploaded",
      "",
      "Tables:",
      ...counts,
      "",
      `Buckets: ${buckets.map((b) => `${b.bucket} (${b.files.length} files)`).join(", ") || "none chosen"}`,
      missing.length ? `\nCould not download ${missing.length} file(s):\n${missing.map((m) => `  ${m}`).join("\n")}` : "",
      "",
      "Restore: create the tables with the SQL files in drizzle/migrations of the GitHub repository,",
      "import each JSON file into its table, and upload files/<bucket>/… into buckets of the same names.",
      "Secrets (Telegram bot token etc.) are not in this archive — add them again on the new host.",
    ].join("\n");
    await zip.add("README.txt", enc.encode(readme), new Date(), true);
    await zip.finish();
    await done();
    return { missing };
  } catch (e) {
    await fail();
    throw e;
  }
}
