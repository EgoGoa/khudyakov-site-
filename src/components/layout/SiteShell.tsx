import type { Metadata, Viewport } from "next";
import { Unbounded, Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import CookieConsent from "@/components/layout/CookieConsent";
import YandexMetrika from "@/components/layout/YandexMetrika";
import Header from "@/components/layout/Header";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import PageBarSpacer from "@/components/layout/PageBarSpacer";
import BottomIsland from "@/components/layout/BottomIsland";
import SiteSearch from "@/components/layout/SiteSearch";
import SoundSystem from "@/components/layout/SoundSystem";
import ConditionalFooter from "@/components/layout/ConditionalFooter";
import VibeRail from "@/components/layout/VibeRail";
import GlobalLead from "@/components/layout/GlobalLead";
import NavPilot from "@/components/layout/NavPilot";
import SkipIntro from "@/components/layout/SkipIntro";
import VoiceAssistant from "@/components/layout/VoiceAssistant";
import InstallApp from "@/components/layout/InstallApp";
import { BIP_SNIPPET } from "@/lib/pwa-snippet";
import ScrollTopButton from "@/components/ui/ScrollTopButton";
import BackgroundFX from "@/components/layout/BackgroundFX";
import MediaGovernor from "@/components/layout/MediaGovernor";
import HeadingFit from "@/components/layout/HeadingFit";
import ScrollQuiet from "@/components/layout/ScrollQuiet";
import PerfGovernor from "@/components/layout/PerfGovernor";
import MotionTier from "@/components/layout/MotionTier";
import { LITE_DETECT_SNIPPET } from "@/lib/lite";
import { SITE_URL, BRAND } from "@/lib/site";
import { BRIEF_EMAIL } from "@/lib/brief";
import { phonesFor } from "@/components/home/direction/contacts";
import OffscreenAnimationPause from "@/components/layout/OffscreenAnimationPause";
import FluidSmoke from "@/components/layout/FluidSmoke";
import CalmMode from "@/components/layout/CalmMode";
import { FullpageProvider } from "@/lib/fullpage";
import { HeaderMenuProvider } from "@/lib/header-menu";
import { CinematicNavProvider } from "@/lib/cinematic-nav";
import { NextIntlClientProvider } from "next-intl";
import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/routing";

// Manrope/Unbounded replaced Montserrat/Oswald site-wide — the earlier pair
// read as generic template type. Both have native Cyrillic (no
// latin-only-with-a-fallback compromise like the old Bebas Neue swap).
const montserrat = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-montserrat",
  // block, а не swap (Егор, 2026-10-20): пока файл шрифта едет, текст
  // невидим, а не набран чужим системным шрифтом, который потом «прыгает»
  // в наш. Файлы свои (same-origin) и предзагружаются, ждать недолго.
  display: "block",
  weight: ["400", "500", "600", "700", "800"],
});

const bebas = Unbounded({
  subsets: ["latin", "cyrillic"],
  variable: "--font-bebas",
  display: "block",
  weight: ["500", "600", "700", "800", "900"],
});

// Моноширинного шрифта больше нет: после запрета тонкого моно (JetBrains
// Mono мелким капсом) его не использовал ни один элемент, а файлы всё равно
// предзагружались на каждой странице. `font-mono` / --font-azeret-mono
// откатываются на системный ui-monospace.

// viewport-fit=cover lets the page run under the notch in landscape so it can
// use the full width of the phone; the safe-area insets are re-applied where
// content needs them (see the `land:` paddings).
export const siteViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Цвет полосы браузера сверху — как у сайта: над шапкой не видно ничего
  // постороннего.
  themeColor: "#0b0b10",
};

export async function siteMetadata(locale: Locale): Promise<Metadata> {
  const t = await translator(locale, "meta");
  const TITLE = t("title");
  const DESCRIPTION = t("description");
  // Картинка ссылки в Telegram и WhatsApp: готовый JPG на каждый язык.
  const OG_IMAGE = { url: `/og/${locale}.jpg`, width: 1200, height: 630, alt: BRAND };
  return {
  // Absolute base for every relative URL below (opengraph-image.tsx included)
  // — without it a shared link resolves those against the visitor's own
  // origin instead of the site's, so Telegram/WhatsApp preview cards showed
  // nothing at all.
  metadataBase: new URL(SITE_URL),
  // Установка как приложения: выбранную иконку окно установки подменяет в
  // этой ссылке (lib/pwa → applyIcon).
  manifest: "/pwa/manifest-hud.webmanifest",
  appleWebApp: { capable: true, title: "HUD", statusBarStyle: "black-translucent" },
  title: TITLE,
  description: DESCRIPTION,
  // "./" — адрес текущей страницы на главном домене: каждая страница сама
  // объявляет себя оригиналом, и копия на vercel.app не спорит с hdkv-ai.ru.
  alternates: { canonical: "./" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "./",
    siteName: BRAND,
    locale: locale === "en" ? "en_US" : "ru_RU",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE.url],
  },
};
}

// Карточка компании для Яндекса и Google (schema.org): название, контакты и
// что работаем по всей России онлайн — из неё поисковик собирает сниппет.
// Словари грузим напрямую, а не через next-intl/server: тот читает язык из
// заголовков запроса, и русские страницы перестали бы быть статичными
// (а на reg.ru — `output: "export"`, без сервера).
async function loadMessages(locale: Locale) {
  return (await import(`../../../messages/${locale}.json`)).default as Record<string, unknown>;
}
async function translator(locale: Locale, namespace: string) {
  return createTranslator({ locale, messages: (await loadMessages(locale)) as never, namespace } as never) as (key: string) => string;
}

const ORGANIZATION_LD = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: BRAND,
  url: SITE_URL,
  telephone: phonesFor("ru").map((p) => p.href.slice(4)),
  email: BRIEF_EMAIL,
  areaServed: { "@type": "Country", name: "Россия" },
  sameAs: ["https://t.me/hdkv", "https://instagram.com/hud.service"],
};

// Название сайта в выдаче Google (над ссылкой вместо голого домена) и
// варианты, которыми его ищут, — в том числе «худ сервис» по-русски.
const WEBSITE_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: BRAND,
  alternateName: ["HUD SERVICE", "Худ сервис", "hud-service.ru"],
  url: `${SITE_URL}/`,
};

// Крестик стартового окна работает и до загрузки скриптов: прячем окно
// флагом, по которому WelcomeOverlay его уже не покажет.
const EARLY_CLOSE_SNIPPET =
  "document.addEventListener('click',function(e){var h=document.documentElement,t=e.target;if(h.hasAttribute('data-welcome-ready')||!t||!t.closest||!(t.closest('.welcome-close')||t.classList.contains('welcome-shell')))return;h.setAttribute('data-welcome-snoozed','');if(window.__hdkvHtml)window.__hdkvHtml['data-welcome-snoozed']=''},true)";

// Заставку ведут скрипты. Если связь медленная и через 4 с их ещё нет, она не
// держит человека на логотипе: мягко гасит окно и открывает сайт (Егор,
// 2026-12-26). Скрипты успели — ничего не делает, дальше идут вводные окна.
// Решение одно и окончательное: метка ставится сразу, иначе опоздавшие на
// долю секунды скрипты возвращали бы окно на экран.
const SPLASH_GUARD_SNIPPET =
  "(function(){var h=document.documentElement,z='data-welcome-snoozed';if(!h.hasAttribute('data-welcome-open')||h.hasAttribute(z))return;setTimeout(function(){if(h.hasAttribute('data-welcome-ready')||h.hasAttribute(z))return;var w=document.querySelector('.welcome-shell');if(w){w.classList.add('is-leaving','is-fading');setTimeout(function(){w.classList.remove('is-fading')},450)}h.setAttribute(z,'');if(window.__hdkvHtml)window.__hdkvHtml[z]=''},4000)})()";

// Нажали ссылку, пока скрипты ещё едут (или React её не перехватил): браузер
// откроет страницу обычной загрузкой. Это переход по сайту, а не новый заход,
// поэтому заставка на новой странице не играет (флаг читает скрипт ниже и
// WelcomeOverlay), а линия ожидания бежит сразу. Слушаем на window в конце
// всплытия: если переход взял на себя React, событие уже отменено.
const EARLY_NAV_SNIPPET =
  "window.addEventListener('click',function(e){var t=e.target,a=t&&t.closest&&t.closest('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||(a.target&&a.target!=='_self')||a.hasAttribute('download')||a.origin!==location.origin||a.pathname===location.pathname||/\\.[a-z0-9]+$/i.test(a.pathname))return;document.documentElement.setAttribute('data-nav','');if(/^(\\/en)?\\/(content|ai|sites|smm)(\\/|$)/.test(a.pathname))try{sessionStorage.setItem('hdkv_soft_nav','1')}catch(x){}});window.addEventListener('pageshow',function(e){if(e.persisted)document.documentElement.removeAttribute('data-nav')})";

// «Начать» в брифе нажали раньше, чем приехали скрипты: запоминаем нажатие,
// Brief выполнит его, как только оживёт. Кнопка сразу показывает, что приняла.
const EARLY_BRIEF_SNIPPET =
  "document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-brief-start]'),h=document.documentElement;if(!b||h.hasAttribute('data-brief-live'))return;window.__hdkvBriefStart=b.getAttribute('data-brief-start');h.setAttribute('data-brief-wait','')},true)";

export default async function SiteShell({
  locale,
  Wrap,
  children,
}: {
  locale: Locale;
  /** Обёртка контекста языка (английская ветка), внутри <body>. */
  Wrap?: React.ComponentType<{ locale: string; children: React.ReactNode }>;
  children: React.ReactNode;
}) {
  const Outer = Wrap ?? (({ children: c }: { children: React.ReactNode }) => <>{c}</>);
  const t = await translator(locale, "meta");
  const organizationLd = {
    ...ORGANIZATION_LD,
    description: t("description"),
    areaServed: { "@type": "Country", name: locale === "en" ? "Russia" : "Россия" },
  };
  const websiteLd = { ...WEBSITE_LD, inLanguage: locale };
  const messages = await loadMessages(locale);
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${montserrat.variable} ${bebas.variable}`}
    >
      <head>
        {/* Marks weak devices / slow connections before first paint so the
            "lite" CSS (globals.css) applies with no flash — see lib/lite.ts. */}
        <script dangerouslySetInnerHTML={{ __html: LITE_DETECT_SNIPPET }} />
        {/* Заставка — только при открытии или обновлении сайта и не чаще раза
            в сутки (Егор, 2026-12-24: «чтобы не забирала много времени, места
            и внимания»). Решает этот скрипт, до первого кадра: показываем —
            сразу пишем отметку на сутки; иначе data-welcome-snoozed прячет
            окно без вспышки, а WelcomeOverlay его не запускает.
            hdkv_soft_nav — обычная загрузка по ходу перехода внутри сайта:
            ещё и первый экран виден сразу (data-quick). data-boot — этап
            очереди загрузки (lib/boot-sequence). __hdkvHtml — копия меток на
            случай, если React пересоздаст страницу (NavPilot). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var h=document.documentElement;h.setAttribute('data-boot','0');if(navigator.standalone||matchMedia('(display-mode: standalone)').matches)h.setAttribute('data-app','');var s=0,k='hdkv_welcome_snoozed_until',u=0,n=Date.now();try{s=sessionStorage.getItem('hdkv_soft_nav');sessionStorage.removeItem('hdkv_soft_nav');u=+localStorage.getItem(k)||0}catch(x){}if(s)h.setAttribute('data-quick','');if(s||u>n||/[?&]vibe(=|&|$)/.test(location.search)||!/^(\\/en)?\\/(content|ai|sites|smm)(\\/|\\.html|$)/.test(location.pathname))h.setAttribute('data-welcome-snoozed','');else{h.setAttribute('data-welcome-open','');try{localStorage.setItem(k,String(n+864e5))}catch(x){}}var m=window.__hdkvHtml={};h.getAttributeNames().forEach(function(a){if(a.indexOf('data-')===0)m[a]=h.getAttribute(a)})}catch(e){}",
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: EARLY_CLOSE_SNIPPET }} />
        <script dangerouslySetInnerHTML={{ __html: SPLASH_GUARD_SNIPPET }} />
        <script dangerouslySetInnerHTML={{ __html: EARLY_NAV_SNIPPET }} />
        <script dangerouslySetInnerHTML={{ __html: EARLY_BRIEF_SNIPPET }} />
        {/* Событие установки приходит один раз и рано — ловим до гидратации. */}
        <script dangerouslySetInnerHTML={{ __html: BIP_SNIPPET }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd) }}
        />
      </head>
      <body className="relative bg-ink font-sans text-paper antialiased">
        <Outer locale={locale}>
        <NextIntlClientProvider locale={locale} messages={messages}>
        <BackgroundFX />
        {/* Уточняет уровень устройства (слабое/среднее/сильное) по видеокарте
            и реальным кадрам и при тормозах снижает его — см. компонент. */}
        <PerfGovernor />
        <MediaGovernor />
        <HeadingFit />
        {/* Плавающие кнопки на телефоне прячутся, пока страница листается. */}
        <ScrollQuiet />
        {/* Замораживает CSS-анимации в блоках за пределами экрана — см.
            сам компонент. Здесь, а не в шаблонах страниц: бесконечные
            анимации (неоновые пульсации кнопок, карточек, фото команды)
            живут на каждой странице сайта. */}
        <OffscreenAnimationPause />
        {/* Звуки интерфейса и смены страниц — см. lib/sound. */}
        <SoundSystem />
        {/* На слабых устройствах анимации появления — без полётов и
            масштабов, только проявление (см. компонент). */}
        <MotionTier>
        <FullpageProvider>
          <CinematicNavProvider>
            <HeaderMenuProvider>
              {/* VibeRail floats on top of the page by design — it does not
                  reserve any layout space, the same way the old FloatingCta
                  button never did either. */}
              <div className="relative z-10">
                <Header />
                {/* Вырез телефона в режиме приложения: страница начинается под шапкой. */}
                <main style={{ paddingTop: "var(--sat)" }}>
                  <Breadcrumbs />
                  <PageBarSpacer />
                  {children}
                </main>
                <ConditionalFooter />
              </div>
              <VibeRail />
              <VoiceAssistant />
              {/* Остров внизу на телефоне (‹ поиск · волна · страница ›) и
                  окно поиска по сайту — на всех страницах. */}
              <BottomIsland />
              <SiteSearch />
              <InstallApp />
              <GlobalLead />
              <CookieConsent />
              <NavPilot />
              <SkipIntro />
              {/* Лишние стрелки вверх-вниз у края на телефоне убраны (Егор, 2026-10-03). */}
              {/* Кнопка «наверх» — здесь, а не в шаблонах страниц: она
                  нужна на каждой странице сайта, и один экземпляр в layout
                  закрывает и разделы, и подстраницы, и служебные. */}
              <ScrollTopButton />
              {/* Низ экрана на телефоне темнее: текст уходит в тень под
                  сферой, стрелками и волной, а не ложится под них (globals.css). */}
              <div aria-hidden="true" className="bottom-fade" />
              {/* ЗАКРЕПЛЕНО: по этой полосе Safari на iOS 26 красит зону под
                  своей нижней панелью (globals.css, «зоны под панелями»). */}
              <div aria-hidden="true" className="safari-bottom-tint" />
            </HeaderMenuProvider>
          </CinematicNavProvider>
        </FullpageProvider>
        </MotionTier>
        {/* Дым за курсором — на всех страницах, от заставки до модалок:
            он сам решает, запускаться ли (только мышь, без reduced-motion),
            и паркует свой цикл, пока курсор стоит. */}
        <FluidSmoke />
        <CalmMode />
        <Analytics />
        <YandexMetrika />
        </NextIntlClientProvider>
        </Outer>
      </body>
    </html>
  );
}
