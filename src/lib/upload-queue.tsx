import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Background uploads for the studio. Files go into one queue that lives outside any tab, so they
 * keep uploading while you switch between admin tabs (only closing or reloading the page stops
 * them — the browser warns first). Every file shows live progress in the dock (UploadDock).
 */
export type UploadItem = { id: string; name: string; size: number; loaded: number; status: "waiting" | "uploading" | "saving" | "done" | "skipped" | "failed"; note?: string; preview?: string };
type Job = { item: UploadItem; file: File; run: (file: File, progress: (loaded: number) => void) => Promise<"done" | "skipped" | string>; settle?: () => void };

let items: UploadItem[] = [];
const jobs: Job[] = [];
/** Failed uploads keep their file and job, so "Retry failed" can send them again. */
const failedJobs = new Map<string, Job>();
const listeners = new Set<() => void>();
const doneHooks = new Set<() => void>();
let active = 0;
const PARALLEL = 3;

const emit = () => { items = [...items]; listeners.forEach((l) => l()); };
type UploadPatch = Partial<UploadItem> & { clearNote?: boolean };
const patch = (id: string, p: UploadPatch) => {
  items = items.map((i) => {
    if (i.id !== id) return i;
    const { clearNote, ...changes } = p;
    const next: UploadItem = { ...i, ...changes };
    if (clearNote) delete next.note;
    return next;
  });
  listeners.forEach((l) => l());
};

function pump() {
  while (active < PARALLEL && jobs.length) {
    const job = jobs.shift()!;
    active++;
    patch(job.item.id, { status: "uploading" });
    job.run(job.file, (loaded) => patch(job.item.id, { loaded, ...(loaded >= job.item.size ? { status: "saving" } : {}) }))
      .then((r) => { if (r !== "done" && r !== "skipped") failedJobs.set(job.item.id, job); patch(job.item.id, r === "done" ? { status: "done", loaded: job.item.size } : r === "skipped" ? { status: "skipped", note: "already in the library" } : { status: "failed", note: r }); })
      .catch((e) => { failedJobs.set(job.item.id, job); patch(job.item.id, { status: "failed", note: (e as Error)?.message || "failed" }); })
      .finally(() => {
        active--;
        job.settle?.();
        if (!jobs.length && !active) doneHooks.forEach((h) => h());
        pump();
      });
  }
}

/** Queues files; the promise resolves once every one of them has finished (uploaded, skipped or failed). */
export function enqueueUploads(files: File[], run: Job["run"]): Promise<void> {
  let left = files.length;
  let resolve!: () => void;
  const all = new Promise<void>((r) => { resolve = r; });
  if (!left) resolve();
  const settle = () => { if (--left === 0) resolve(); };
  for (const file of files) {
    const preview = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
    const item: UploadItem = { id: crypto.randomUUID(), name: file.name, size: file.size, loaded: 0, status: "waiting", ...(preview === undefined ? {} : { preview }) };
    items = [...items, item];
    jobs.push({ item, file, run, settle });
  }
  emit();
  pump();
  return all;
}
/** Sends every failed upload again (same file, same destination). */
export function retryFailed() {
  const again = [...failedJobs.values()];
  failedJobs.clear();
  for (const job of again) { delete job.settle; jobs.push(job); patch(job.item.id, { status: "waiting", loaded: 0, clearNote: true }); }
  pump();
}
export const clearFinished = () => {
  failedJobs.clear(); items.filter((i) => i.status !== "waiting" && i.status !== "uploading" && i.status !== "saving").forEach((i) => i.preview && URL.revokeObjectURL(i.preview)); items = items.filter((i) => i.status === "waiting" || i.status === "uploading" || i.status === "saving"); emit(); };
export const isUploading = () => items.some((i) => i.status === "waiting" || i.status === "uploading" || i.status === "saving");
/** Called once whenever the queue empties — e.g. to reload the library. */
export function onUploadsFinished(fn: () => void) { doneHooks.add(fn); return () => { doneHooks.delete(fn); }; }
export function useUploads() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => items, () => items);
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e) => { if (isUploading()) { e.preventDefault(); e.returnValue = ""; } });
}

/** Uploads one file to Storage with real progress (XHR); falls back to the normal upload. */
export async function uploadWithProgress(bucket: string, path: string, file: File, onProgress: (loaded: number) => void, cacheControl = "31536000") {
  const base = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.replace(/\/+$/, "");
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (base && key && token) {
    const ok = await new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${base}/storage/v1/object/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`);
      xhr.setRequestHeader("apikey", key);
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      xhr.setRequestHeader("cache-control", `max-age=${cacheControl}`);
      xhr.setRequestHeader("x-upsert", "false");
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded); };
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
      xhr.onerror = () => resolve(false);
      xhr.send(file);
    });
    if (ok) { onProgress(file.size); return; }
  }
  const up = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, cacheControl });
  if (up.error) throw up.error;
  onProgress(file.size);
}
