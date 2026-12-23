import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Studio → Backup. Everything the site keeps outside the code: every database table as JSON and
 * every stored file (photos, previews, client galleries). The studio pulls it piece by piece and
 * packs a ZIP in the browser, so a move away from Lovable Cloud never depends on Lovable itself.
 */
export const BACKUP_TABLES = ["booking_requests", "client_deliveries", "client_delivery_events", "client_delivery_files", "client_portals", "media", "message_templates", "page_views", "photoshoot_images", "photoshoots", "reviews", "site_settings", "studio_clients", "user_roles"] as const;

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("Forbidden");
}

const PAGE = 1000;

type BackupValue = string | number | boolean | null | BackupValue[] | { [key: string]: BackupValue };
type BackupRow = Record<string, BackupValue>;

/** One page (1000 rows) of a table, oldest first where the table has a created_at/id to sort by. */
export const backupTable = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { table: string; from: number }) => input)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    if (!(BACKUP_TABLES as readonly string[]).includes(data.table)) throw new Error("Unknown table");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const sb = supabaseAdmin as any;
    const range = (q: any) => q.range(data.from, data.from + PAGE - 1);
    let res = await range(sb.from(data.table).select("*").order("id", { ascending: true }));
    if (res.error) res = await range(sb.from(data.table).select("*"));
    if (res.error) throw new Error(`${data.table}: ${res.error.message}`);
    const rows = (res.data ?? []) as BackupRow[];
    return { rows, more: rows.length === PAGE };
  });

type StoredFile = { path: string; size: number };

/** Every bucket and every file in it (folders walked recursively). */
export const backupFiles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: buckets, error } = await supabaseAdmin.storage.listBuckets();
    if (error) throw new Error(error.message);
    const out: { bucket: string; files: StoredFile[] }[] = [];
    for (const b of buckets ?? []) {
      const files: StoredFile[] = [];
      const walk = async (prefix: string) => {
        for (let offset = 0; ; offset += PAGE) {
          const { data: items, error: e } = await supabaseAdmin.storage.from(b.name).list(prefix, { limit: PAGE, offset, sortBy: { column: "name", order: "asc" } });
          if (e) throw new Error(`${b.name}: ${e.message}`);
          for (const it of items ?? []) {
            const path = prefix ? `${prefix}/${it.name}` : it.name;
            if (it.id === null) await walk(path);
            else if (it.name !== ".emptyFolderPlaceholder") files.push({ path, size: Number((it.metadata as { size?: number } | null)?.size ?? 0) });
          }
          if (!items || items.length < PAGE) break;
        }
      };
      await walk("");
      out.push({ bucket: b.name, files });
    }
    return { buckets: out };
  });

/** Hour-long download links for up to 200 files of one bucket. */
export const signBackupFiles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { bucket: string; paths: string[] }) => ({ bucket: String(input.bucket), paths: input.paths.slice(0, 200).map(String) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error } = await supabaseAdmin.storage.from(data.bucket).createSignedUrls(data.paths, 3600);
    if (error) throw new Error(error.message);
    return { urls: (signed ?? []).map((s) => ({ path: s.path ?? "", url: s.signedUrl ?? "" })) };
  });
