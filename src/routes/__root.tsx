import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { trackView } from "../lib/analytics.functions";
import { I18nProvider, getSiteInfo, useI18n } from "../lib/i18n";
import { applySiteCategories } from "../content/categories";
import { getSiteCategories } from "../lib/portfolio.functions";

import { LightboxProvider } from "../components/Lightbox";
import { PortfolioProvider } from "../components/PortfolioOverlay";
import { Toaster } from "../components/ui/sonner";
import { SocialRail } from "../components/SocialRail";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { installSlideLinks } from "../lib/slide";

function Fallback({ meta, t1, t2, text, actions }: { meta: string; t1: string; t2: string; text: string; actions: ReactNode }) {
  return (
    <main className="flex min-h-[100svh] flex-col bg-background text-paper">
      <header className="px-5 py-5 md:px-10 md:py-7">
        <a href="/" className="wordmark text-paper transition-opacity hover:opacity-70">Gor Arsakjan</a>
      </header>
      <section className="flex flex-1 flex-col justify-end px-5 pb-12 md:px-10 md:pb-16">
        <p className="meta text-paper/55">{meta}</p>
        <h1 className="display mt-5 text-[clamp(3rem,11vw,7.5rem)] leading-[0.95]">{t1} <em>{t2}</em></h1>
        <p className="mt-6 max-w-md text-sm text-paper/70 md:text-base">{text}</p>
        <div className="mt-8 flex flex-wrap gap-2.5">{actions}</div>
      </section>
    </main>
  );
}

function NotFoundComponent() {
  const { t } = useI18n();
  return (
    <Fallback
      meta={t("nf.meta")} t1={t("nf.t1")} t2={t("nf.t2")} text={t("nf.p")}
      actions={
        <>
          <Link to="/" className="meta rounded-full bg-paper px-5 py-3 text-ink transition-opacity hover:opacity-90">{t("nf.home")}</Link>
          <a href="/#disciplines" className="glass meta rounded-full px-5 py-3 text-paper">{t("nav.explore")}</a>
        </>
      }
    />
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const { t } = useI18n();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <Fallback
      meta={t("err.meta")} t1={t("err.t1")} t2={t("err.t2")} text={t("err.p")}
      actions={
        <>
          <button onClick={() => { router.invalidate(); reset(); }} className="meta rounded-full bg-paper px-5 py-3 text-ink transition-opacity hover:opacity-90">{t("err.retry")}</button>
          <a href="/" className="glass meta rounded-full px-5 py-3 text-paper">{t("err.home")}</a>
        </>
      }
    />
  );
}

installSlideLinks();

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      // Browser bars follow the page, never the wine of the intro.
      { name: "theme-color", content: "#161616" },
      { title: "Gor Arsakjan — Photography & film in Tallinn" },
      { name: "description", content: "Photography, film & visual storytelling, made in Tallinn." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      // Default link preview for every page (client gallery links included): the logo on dark. Pages with their own picture override it.
      { property: "og:image", content: "https://www.thegodnamed.ee/brand/og.jpg?v=10" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: "https://www.thegodnamed.ee/brand/og.jpg?v=10" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo:wght@800&family=Inter:wght@500&family=Instrument+Serif:ital@0;1&family=Noto+Serif+Display:ital,wdth,wght@0,62.5..100,300..500;1,62.5..100,300..500&family=Manrope:wght@400;500;600&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico?v=3", sizes: "any" },
      { rel: "icon", href: "/icon-512.png?v=3", type: "image/png", sizes: "512x512" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=3" },
    ],
  }),
  // Language, address and the categories saved in the studio (they shape the menu and the category pages).
  loader: async () => { const [info, categories] = await Promise.all([getSiteInfo(), getSiteCategories().catch(() => null)]); applySiteCategories(categories); return { ...info, categories }; },
  staleTime: Infinity,
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html suppressHydrationWarning lang={(useRouterState({ select: (st) => (st.matches[0]?.loaderData as { lang?: string } | undefined)?.lang }) ?? "en")}>
      <head>
        <HeadContent />
        {/* Without scripts, photos that wait to fade in must still show. */}
        <noscript><style>{"[data-fade]{opacity:1!important}"}</style></noscript>
        {/* Safety net: if the page's scripts never start (a failed download, an old cached file), reveal
            everything that was waiting for its fade-in animation instead of leaving blank blocks. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "setTimeout(function(){if(document.documentElement.dataset.hydrated)return;document.querySelectorAll('[style*=\"opacity\"],[data-fade]').forEach(function(e){e.style.opacity='1';e.style.transform='none';e.style.filter='none'})},3000)",
          }}
        />
        {/* Intro: once per visit, the logo comes into focus while the site loads (see #splash in styles.css).
            Runs before the first paint; skipped for the studio, client pages and reduced motion. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var d=document.documentElement;if(/^\\/(admin|auth|g\\/|c\\/)/.test(location.pathname)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;try{if(sessionStorage.getItem('tgn-intro'))return;sessionStorage.setItem('tgn-intro','1')}catch(e){}d.setAttribute('data-splash','on');var t0=Date.now(),gone=false;function out(){if(gone)return;gone=true;d.setAttribute('data-splash','out');setTimeout(function(){d.removeAttribute('data-splash')},900)}function ready(){setTimeout(out,Math.max(0,2250-(Date.now()-t0)))}if(document.readyState==='complete')ready();else addEventListener('load',ready);setTimeout(out,3800)})()",
          }}
        />
      </head>
      <body>
        <div id="splash" aria-hidden="true"><img src="/brand/splash-logo.webp?v=2" alt="" width={1400} height={184} fetchPriority="high" decoding="async" /></div>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

let appliedFrom: unknown = undefined;
function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const standalone = useRouterState({ select: (s) => s.location.pathname.replace(/\/$/, "") === "/links" });
  const loaded = Route.useLoaderData();
  const lang = loaded?.lang ?? "en";
  // Same categories on the server and in the browser before anything renders.
  // Only when the loaded list itself changes, so a save in the studio is not undone by a re-render.
  if (appliedFrom !== loaded) { appliedFrom = loaded; applySiteCategories(loaded?.categories ?? null); }
  // Tells the safety-net script in <head> that scripts are running and animations are in charge.
  useEffect(() => { document.documentElement.dataset["hydrated"] = "1"; }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider initial={lang}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <LightboxProvider><PortfolioProvider>
        <Outlet />
      </PortfolioProvider></LightboxProvider>
      {!standalone && <SocialRail />}
      <Toaster position="bottom-center" />
      <ViewTracker />
      </I18nProvider>
    </QueryClientProvider>
  );
}

/** Cookie-free page-view counting: one call per page change (private pages are skipped server-side). */
function ViewTracker() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const track = useServerFn(trackView);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current === path) return;
    const first = last.current === null;
    last.current = path;
    void track({ data: { path, referrer: first ? document.referrer : "" } }).catch(() => {});
  }, [path, track]);
  return null;
}
