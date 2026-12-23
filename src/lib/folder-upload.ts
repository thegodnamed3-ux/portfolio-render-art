/** Files picked or dropped together with the folder they came from (the top folder's name), so the library can keep them grouped. */
export type FolderFile = { file: File; folder: string | null };

const clean = (name: string) => name.replace(/\s+/g, " ").trim().slice(0, 80) || null;

/** From an <input webkitdirectory>: every file knows its path inside the chosen folder. */
export function filesFromInput(list: FileList | null): FolderFile[] {
  // Folders also hold hidden files (.DS_Store) and non-photos: keep the photos.
  return Array.from(list ?? []).filter((f) => !f.name.startsWith(".") && (f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif|tiff?|avif)$/i.test(f.name))).map((file) => {
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || "";
    return { file, folder: rel.includes("/") ? clean(rel.split("/")[0]!) : null };
  });
}

type Entry = { isFile: boolean; isDirectory: boolean; name: string; file?: (ok: (f: File) => void, err: (e: unknown) => void) => void; createReader?: () => { readEntries: (ok: (e: Entry[]) => void, err: (e: unknown) => void) => void } };

async function walk(entry: Entry, folder: string | null, out: FolderFile[]) {
  if (entry.isFile && entry.file) {
    const file = await new Promise<File>((ok, err) => entry.file!(ok, err));
    if (!file.name.startsWith(".") && (file.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif|tiff?|avif)$/i.test(file.name))) out.push({ file, folder });
  } else if (entry.isDirectory && entry.createReader) {
    const reader = entry.createReader();
    // readEntries hands out at most ~100 entries per call: keep asking until it returns none.
    for (;;) {
      const batch = await new Promise<Entry[]>((ok, err) => reader.readEntries(ok, err));
      if (!batch.length) break;
      for (const e of batch) await walk(e, folder, out);
    }
  }
}

/** From a drop: loose photos have no folder; a dropped folder (and everything inside it) gets the folder's name. */
export async function filesFromDrop(dt: DataTransfer): Promise<FolderFile[]> {
  const entries = Array.from(dt.items ?? [])
    .map((it) => (it as DataTransferItem & { webkitGetAsEntry?: () => Entry | null }).webkitGetAsEntry?.() ?? null)
    .filter((e): e is Entry => !!e);
  if (!entries.length) return Array.from(dt.files ?? []).map((file) => ({ file, folder: null }));
  const out: FolderFile[] = [];
  for (const e of entries) await walk(e, e.isDirectory ? clean(e.name) : null, out);
  return out;
}

/** Spread onto an <input type="file"> to let it pick a whole folder. */
export const pickFolder = { webkitdirectory: "", directory: "" } as Record<string, string>;
