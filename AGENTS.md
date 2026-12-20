<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Apply the shared `wordmark` utility to every visible brand name; keep its font isolated from display and body tokens so identity updates never change other typography.
- Portfolio content (categories, media, contact links) lives in `src/content/`, separate from components, so content can change without touching layouts; `media.ts` was generated from the original Wfolio site.
- The fullscreen viewer is a context provider mounted in `__root.tsx`; pages call `useLightbox().open(items, i)` so the page underneath stays mounted.
- Photoshoot stacks live in the database (media → photoshoots → photoshoot_images) and are edited at /admin; public pages read only `published` shoots via a server function, so content changes need no code edits.
- Admin rights come from the `user_roles` table (first account created is granted admin by a trigger); never trust client-side flags.
- Uploaded photos go to the private `portfolio` bucket and are served through long-lived signed URLs, because public buckets are blocked in this workspace.
- Client deliveries (finished photos for a client) live in `client_deliveries` → `client_delivery_files` and the private `client-deliveries` bucket, managed in the studio's "Client delivery" tab. Anonymous users have no table or bucket access; the public page `/g/$token` resolves the secret token through a service-role server function and hands out day-long signed URLs. Originals are stored untouched (object name ends with the sanitized original file name, so signed downloads keep it); a ≤2048px JPEG preview is generated in the browser at upload. "Download all" builds a stored ZIP in the browser (`src/lib/zip.ts`), streaming to disk where the File System Access API exists.
- Reviews live in `reviews` (pending → approved/hidden), moderated in the studio's "Reviews" tab. Clients submit only through an active delivery link (`submitReview` checks the token, max 5 per delivery); the website reads approved ones through `getApprovedReviews`. Anonymous users have no direct table access. The homepage Contact band (`ContactSection`) shows a "Reviews →" pill only when approved reviews exist; it slides the band sideways to a glass window of review cards.
- "Selected works" on the homepage is `site_settings.featured_work` (photos + captions) and `featured_columns` (2–6 per row on desktop), edited under Homepage in the studio with a live preview. `WorkGrid` does the layout: equal frames, an unfinished last row centred via a doubled track grid; phones show two per row (first frame full width when the count is odd).
- Deliveries can carry a password (`password_hash` = SHA-256 of "<delivery id>:<password>", see `delivery-hash.ts`) and an `expires_at`. Every client-side action goes through `delivery-auth.server.ts` (`checkAccess` / `requireAccess`), which checks token, active flag, expiry and password. Proofing marks (`favorite`, `client_note`) live on `client_delivery_files`; opens/downloads are logged in `client_delivery_events` and summarised in the studio.
- Telegram: `telegram.server.ts` sends to the studio chat with the TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID secrets. Used for booking requests (`booking.functions.ts`, form in the Contact band) and for new reviews (best-effort; a failed message never fails the review).
- Photos originally imported from Wfolio pointed at its CDN. The Media library has a "Move all photos from Wfolio" panel (`wfolio-migrate.functions.ts`) that copies them into the `portfolio` bucket under `wfolio/` and swaps the links (media rows, then homepage settings, writing code defaults into settings). After it runs, the site no longer loads anything from Wfolio.
- Review alerts in Telegram carry Publish / Hide buttons. Presses arrive at the server route `/api/telegram` (`telegram-webhook.server.ts`), verified by a secret derived from the bot token and by the studio chat id; the webhook is registered from the studio's Reviews tab ("Connect buttons", on the published site).
- "Watermark until paid" (`client_deliveries.watermark`): the studio bakes a tiled "thegodnamed" watermark into a second ≤2048px preview (`preview_wm_path`, generated in the browser on switch-on and on upload). While on, `getDelivery` signs only those previews and no originals, so nothing full-quality reaches the client; files without a baked copy get a CSS overlay.
- Visit statistics are cookie-free: `ViewTracker` in `__root.tsx` calls `trackView` on each page change (admin, auth, client galleries and API are skipped; bots ignored). `page_views` keeps path, referrer source, country, device and a daily salted hash instead of the IP. Studio → Analytics shows them; the first visit of a new ISO week sends last week's summary to Telegram (`site_settings.report_week` guards against duplicates).
- Languages: `src/lib/i18n.tsx` holds the EN/ET/RU dictionary, plural helper and `LangSwitch`. The root loader (`getLang`) picks the language from the `lang` cookie, else Accept-Language, so SSR and client agree. Public UI strings go through `useI18n().t(key)`; the studio (admin) stays English; the privacy page keeps a full EN/ET/RU text per language; the hero slogan "Beyond the obvious." stays English in every language. Category titles are translated by slug (`useCategoryTitle`).
- Delivery alerts: first open and every ZIP download ping Telegram (`logDeliveryEvent`). Links expiring within 3 days get one reminder (`reminders.server.ts`, run at most every 6 h from page-view tracking and the studio's Telegram status check) with an "Extend 2 weeks" button handled by the webhook (`dl:x:<id>`); changing the expiry date clears `expiry_reminded_at`.

## Error pages, sign-in, speed (Oct 2026)
- 404 / error components in `__root.tsx` share `Fallback` (dark, display serif, localized keys `nf.*`, `err.*`). `src/lib/error-page.ts` is the raw-HTML SSR fallback in the same look.
- `/auth` loads `getHomeMedia()` and uses the first hero photo, blurred, behind a glass sign-in panel.
- Speed: first hero frame is preloaded (`links` in `/` head) with fetchPriority high; `HomeImage.sm` (600px) is saved from the library and backfilled in `getHomeMedia` for older featured_work entries so `Frame` gets a srcSet.

## Motion (Oct 2026)
- Photos fade in once loaded (`useFadeIn` in `Frame.tsx`, `data-fade`; a `<noscript>` rule in `__root.tsx` keeps them visible without JS).
- Selected works rise into view on scroll (`Frame` `reveal` delay, staggered by column); hover = slight zoom + brighter caption (`hover` prop; desktop only via Tailwind hover).
- Hero title lines slide up out of masks (`line-mask` / `line-up` utilities in `styles.css`, CSS-only so it runs before hydration).
- The viewer grows out of the clicked photo and shrinks back on close if still on it: callers pass `origin` (`originOf(el)`) in `open(..., { origin })`.
- Everything respects prefers-reduced-motion.
- Selected works on phones: `site_settings.featured_columns_mobile` (1–3, NULL = 2), set by the studio slider while the preview is on Phone (migration 0021).
- Full-screen gallery: `/gallery/$category` (expand icon in the glass explorer header) shows every photo of a category in a glass page with the same category pills; photos open the viewer with zoom-from-origin.
- Selected works spotlight: `site_settings.featured_spotlight` (photos + captions, migration 0023) → `Spotlight.tsx` above the grid: desktop = large photo + caption, counter, thumbnails, arrows; phones = sideways strip. Edited in the studio above the grid editor.
- Desktop menu = `DockMenu` in `SiteNav.tsx`: column on the right of the homepage first screen (staggered fade); scrolling or "—" flows it into a round glass button with a radial shade; the button reopens the column (click outside / Esc closes). Phones keep the hamburger.
- Archive (`/gallery/$category`) shows each shoot folded as a small cover (3 per row on phones); a shoot opens on its own glass page `/gallery/$category/$shoot` (file `gallery.$category_.$shoot.tsx`, not nested) with a back pill to the Archive. Shared bits in `ArchiveParts.tsx`.

## Typographic pass (Oct 2026)
- The previous "glass pills" design is saved as branch `backup/design-glass-2026-10-18` (commit c8f5825). To roll back, restore files from it in a NEW commit on main — never reset/force-push.
- Controls are text now: `link-u` (hairline draws in on hover) / `link-on` (always underlined) utilities in `styles.css`; section indices "01 —"…"04 —"; edge-to-edge SVG wordmark in the Contact footer; Disciplines titles go italic on hover; viewer/spotlight counters in serif italic; reviews set as pull quotes.
- Speed: `getHomeMedia` reads site_settings in one `select("*")` and backfills missing `sm` once (written back with the service role). Archive uses `getArchiveShoots` (title, cover, count only); a shoot page uses `getPublishedShoot(id)`.
- Media library folders (Dec 2026): a folder is the photos' `media.album` (no migration). "Upload folder" / dropping a folder sets it to the folder name (`src/lib/folder-upload.ts`); folder tiles above the grid, inside a folder: back, rename, "Download folder" (ZIP named after it); selection: Move to folder / Out of folder. Wfolio-imported albums show up as folders too.
