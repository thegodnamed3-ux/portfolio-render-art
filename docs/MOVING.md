# Moving this site off Lovable

Everything needed to run the site without Lovable. Keep this file and the monthly backup ZIP together.

## What lives where
| Part | Where | How to keep it |
|---|---|---|
| Code | this GitHub repository | already safe; "Download ZIP" on GitHub now and then |
| Database schema | `drizzle/migrations/*.sql` (run in order) | in the repository |
| Data + photos | Lovable Cloud (Supabase) | Studio → **Backup** → `backup-thegodnamed-<date>.zip` once a month |
| Domain + DNS | veebimajutus.ee (`thegodnamed.ee`) | keep the login; screenshot the DNS records |
| Secrets | Lovable Cloud → Secrets | values only in your password manager, never in chats or code |
| Admin sign-in | Supabase Auth (Google / Apple / email) | not in the backup; see step 5 |

## Secrets the code reads
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` — studio notifications (token from @BotFather)
- `RESEND_API_KEY`, `RESEND_FROM` — client emails (optional)
- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — come from the new Supabase project
- `LOVABLE_CRON_SECRET` — only on Lovable; not needed elsewhere

## Steps (about a day)
1. Create a free Supabase project. In its SQL editor run every file of `drizzle/migrations` in order.
2. Create the storage buckets with the same names as the `files/` folders in the backup ZIP (private) and upload their contents.
3. Import each `database/<table>.json` into its table (Supabase table editor → Import, or a short script).
4. Deploy the code to Cloudflare Workers / Vercel / Netlify (TanStack Start), with the secrets above as environment variables.
5. Sign in once on the new site: the first account becomes admin (trigger in the migrations). Google/Apple sign-in needs its own OAuth app in Supabase → Auth → Providers.
6. Point the domain's DNS at the new host in veebimajutus; remove the Lovable A/TXT records. Keep the `google-site-verification` TXT record.
7. Telegram buttons: open the studio on the new site → Reviews / Settings → "Connect buttons" (registers the webhook again).
