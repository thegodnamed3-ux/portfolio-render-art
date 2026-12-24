import { imageSize } from "@/lib/image-size";

/**
 * Photos sent to the studio bot land in the media library.
 * - Send photos as "File" (document) to keep the originals; normal photos are compressed by Telegram.
 * - The caption becomes the folder; an album's caption names the whole album. No caption → "Telegram YYYY-MM-DD".
 * - A caption starting with "hora" goes to HŌRA Studios, with "tgn" / "thegodnamed" to the Gor Arsakjan site;
 *   otherwise the photos stay on the site the bot is connected to. With one bot for both sites the message is
 *   handed over to the other site (signed with a secret both derive from the bot token).
 * Telegram lets bots download files up to 20 MB.
 */
type Target = "tgn" | "hora";
const SELF: Target = "tgn";
const ORIGIN: Record<Target, string> = { tgn: "https://www.thegodnamed.ee", hora: "https://www.horastudios.ee" };
const BUCKET = "portfolio";

async function tg(method: string, payload: Record<string, unknown>): Promise<any> {
  const token = process.env["TELEGRAM_BOT_TOKEN"];
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    return await res.json();
  } catch { return null; }
}

/** Secret for handing a message from one site to the other; both sites derive it from the same bot token. */
export async function forwardSecret(): Promise<string | null> {
  const token = process.env["TELEGRAM_BOT_TOKEN"];
  if (!token) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${token}:studio-upload-forward`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 48);
}

function readCaption(caption: string): { target: Target; folder: string | null } {
  const tidy = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 80) || null;
  const hora = /^\s*(?:h[oō]ra(?:\s*studios)?)\b[\s:—–-]*([\s\S]*)$/i.exec(caption);
  if (hora) return { target: "hora", folder: tidy(hora[1] ?? "") };
  const tgn = /^\s*(?:tgn|thegodnamed)\b[\s:—–-]*([\s\S]*)$/i.exec(caption);
  if (tgn) return { target: "tgn", folder: tidy(tgn[1] ?? "") };
  return { target: SELF, folder: tidy(caption) };
}

const today = () => new Date().toISOString().slice(0, 10);

/** Albums arrive as one message per photo with the caption on the first: remember what the first one said. */
async function rememberGroup(id: string, v: { target: Target; folder: string | null }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.storage.from(BUCKET).upload(`telegram/groups/${id}.json`, new Blob([JSON.stringify(v)], { type: "application/json" }), { upsert: true, contentType: "application/json" });
}
async function recallGroup(id: string): Promise<{ target: Target; folder: string | null } | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.storage.from(BUCKET).download(`telegram/groups/${id}.json`);
  if (!data) return null;
  try { return JSON.parse(await data.text()); } catch { return null; }
}

const react = (msg: any, emoji: string) => tg("setMessageReaction", { chat_id: msg.chat.id, message_id: msg.message_id, reaction: [{ type: "emoji", emoji }] });
const reply = (msg: any, text: string) => tg("sendMessage", { chat_id: msg.chat.id, text, reply_parameters: { message_id: msg.message_id, allow_sending_without_reply: true } });

const HELP = [
  "Send photos here and they go to the media library.",
  "",
  "• Send them as File to keep the originals (photos sent normally are compressed by Telegram).",
  "• The caption becomes the folder; one caption on an album names the whole album.",
  "• Start the caption with “hora” for HŌRA Studios, or “tgn” for the Gor Arsakjan site.",
  "• Up to 20 MB per file.",
].join("\n");

/** Handles a message in the studio chat. `given` is set when the other site handed the message over. */
export async function handleTelegramMessage(msg: any, given?: { folder: string | null }): Promise<{ ok: boolean; result?: string }> {
  if (String(msg?.chat?.id ?? "") !== String(process.env["TELEGRAM_CHAT_ID"] ?? "")) return { ok: false };
  const doc = msg.document && String(msg.document.mime_type ?? "").startsWith("image/") ? msg.document : null;
  const photo = Array.isArray(msg.photo) && msg.photo.length ? msg.photo[msg.photo.length - 1] : null;
  if (!doc && !photo) {
    if (!given && typeof msg.text === "string" && /^\/(start|help|upload)\b/i.test(msg.text)) await reply(msg, HELP);
    else if (!given && msg.document) await reply(msg, "Only photos (JPG, PNG, WebP) can go to the library.");
    return { ok: false };
  }

  // Where it goes, and into which folder.
  let where: { target: Target; folder: string | null };
  if (given) where = { target: SELF, folder: given.folder };
  else {
    const caption = typeof msg.caption === "string" ? msg.caption.trim() : "";
    const group = msg.media_group_id ? String(msg.media_group_id) : null;
    if (caption) {
      where = readCaption(caption);
      if (group) await rememberGroup(group, where).catch(() => {});
    } else if (group) {
      // The captioned first photo may still be on its way.
      let found = await recallGroup(group);
      if (!found) { await new Promise((r) => setTimeout(r, 1500)); found = await recallGroup(group); }
      where = found ?? { target: SELF, folder: null };
    } else where = { target: SELF, folder: null };
    where = { ...where, folder: where.folder ?? `Telegram ${today()}` };
  }

  // For the other site: hand the message over (works when both sites use the same bot).
  if (where.target !== SELF) {
    const secret = await forwardSecret();
    const res = secret ? await fetch(`${ORIGIN[where.target]}/api/telegram`, { method: "POST", headers: { "content-type": "application/json", "x-studio-forward": secret }, body: JSON.stringify({ message: msg, folder: where.folder }) }).catch(() => null) : null;
    const out = res?.ok ? ((await res.json().catch(() => null)) as { ok?: boolean; result?: string } | null) : null;
    if (out?.ok) await react(msg, out.result === "skipped" ? "🤝" : "👌");
    else await reply(msg, `Could not send this to ${where.target === "hora" ? "HŌRA Studios" : "the Gor Arsakjan site"}${out?.result ? `: ${out.result}` : ""}.`);
    return { ok: !!out?.ok, ...(out?.result === undefined ? {} : { result: out.result }) };
  }

  const file = doc ?? photo;
  if (Number(file.file_size) > 20 * 1024 * 1024) {
    await reply(msg, "This file is larger than 20 MB — Telegram does not let bots download it. Upload it in the studio instead.");
    return { ok: false, result: "larger than 20 MB" };
  }
  const meta = await tg("getFile", { file_id: file.file_id });
  const path = meta?.result?.file_path as string | undefined;
  const token = process.env["TELEGRAM_BOT_TOKEN"];
  const bytes = path && token ? await fetch(`https://api.telegram.org/file/bot${token}/${path}`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null) : null;
  if (!bytes) { if (!given) await reply(msg, "Could not download this photo from Telegram."); return { ok: false, result: "download failed" }; }

  const name: string = doc?.file_name || `telegram-${msg.message_id}.${(path ?? "").split(".").pop() || "jpg"}`;
  const mime: string = doc?.mime_type || "image/jpeg";
  const size = imageSize(new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 262144))) ?? (photo ? { w: photo.width, h: photo.height } : { w: 1500, h: 1000 });
  try {
    const result = await saveToLibrary(new Uint8Array(bytes), name, mime, size, where.folder);
    if (!given) await react(msg, result === "skipped" ? "🤝" : "👌");
    return { ok: true, result };
  } catch (e) {
    if (!given) await reply(msg, `Could not save “${name}”: ${(e as Error).message}`);
    return { ok: false, result: (e as Error).message };
  }
}

/** Gor Arsakjan site: original into the private bucket, a long signed link, a media row in the folder. */
async function saveToLibrary(bytes: Uint8Array, name: string, mime: string, size: { w: number; h: number }, folder: string | null): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const ext = (name.split(".").pop() || "jpg").toLowerCase();
  const path = `uploads/${crypto.randomUUID()}.${ext}`;
  const up = await supabaseAdmin.storage.from("portfolio").upload(path, bytes, { contentType: mime, cacheControl: "31536000" });
  if (up.error) throw new Error(up.error.message);
  const signed = await supabaseAdmin.storage.from("portfolio").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (signed.error) throw new Error(signed.error.message);
  const url = signed.data.signedUrl;
  // Light website copies are made later by "Optimise for web" in the studio.
  const { error } = await supabaseAdmin.from("media").insert({ sm: url, src: url, full_src: url, w: size.w, h: size.h, storage_path: path, album: folder });
  if (error) throw new Error(error.message);
  return "done";
}
