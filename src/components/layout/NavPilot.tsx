"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BRIEF_HREFS, CALCULATOR_HREFS, currentBriefHref } from "@/features/brief/registry";
import { serviceMeta, serviceOrder } from "@/lib/service-content";
import { localizeHref } from "@/i18n/href";
import { arriveNav, beginHistoryNav, markRoutesReady } from "@/lib/nav-pace";

// Очередь предзагрузки страниц. Раньше каждая ссылка на экране готовила свою
// страницу сама, вразнобой с видео: четыре главных раздела приходили
// последними, на 13-й секунде, и до этого переход ждал сеть по 3–5 с.
//   1. четыре главных раздела и бриф текущего — сразу, до видео;
//   2. страницы, чьи ссылки стоят на экране, и брифы — по две, когда сеть
//      освободилась;
//   3. любая другая — в момент касания или наведения, до самого нажатия.
// Готовая страница открывается из памяти, без сети.

/** Дольше видео не держим: на очень слабой сети лучше оно, чем пустой фон. */
const ROUTES_MAX_MS = 2500;
const POSTERS = ["content", "ai", "sites", "smm"].map((s) => `/images/${s}-reel-poster.jpg`);

const clean = (p: string) => p.replace(/\/+$/, "") || "/";

function inner(el: EventTarget | null): string | null {
  const a = (el as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || a.target === "_blank" || a.hasAttribute("download") || a.origin !== location.origin) return null;
  const path = clean(a.pathname);
  if (path === clean(location.pathname) || /\.[a-z0-9]+$/i.test(path)) return null;
  return path;
}

/** Данные страницы уже приехали? Имя файла: /ai/__next.….__PAGE__.txt */
function loaded(path: string) {
  return performance
    .getEntriesByType("resource")
    .some((e) => e.name.includes(`${path}/__next.`) && e.name.includes("__PAGE__"));
}

export default function NavPilot() {
  const router = useRouter();
  const pathname = usePathname();
  const warmed = useRef(new Set<string>());
  const mainsReady = useRef(false);

  // Изредка React бракует готовую разметку (ошибка #418) и строит страницу
  // заново, стирая с <html> метки из <head>: заставка всплывала повторно, а
  // слабое устройство теряло облегчённый режим. Возвращаем до первого кадра.
  useLayoutEffect(() => {
    const marks = (window as Window & { __hdkvHtml?: Record<string, string> }).__hdkvHtml;
    const html = document.documentElement;
    for (const [k, v] of Object.entries(marks ?? {})) if (!html.hasAttribute(k)) html.setAttribute(k, v);
  }, []);

  useEffect(() => {
    // Запас буфера: по записям о загрузках судим, что страница готова.
    performance.setResourceTimingBufferSize?.(1500);
    const mains = serviceOrder
      .map((k) => localizeHref(`/${serviceMeta[k].slug}`))
      .filter((p) => p !== clean(location.pathname));
    mains.forEach((p) => {
      warmed.current.add(p);
      router.prefetch(p);
    });
    // Бриф текущего раздела — следом, пока видео ещё не заняло сеть (Егор,
    // 2026-12-24): иначе «Заполнить бриф» в первые секунды ждал ролики.
    const brief = localizeHref(currentBriefHref());
    if (brief !== clean(location.pathname)) {
      warmed.current.add(brief);
      router.prefetch(brief);
    }
    const since = performance.now();
    const done = () => {
      window.clearInterval(id);
      mainsReady.current = true;
      markRoutesReady();
      window.dispatchEvent(new Event(MAINS_EVENT));
    };
    const id = window.setInterval(() => {
      if (performance.now() - since > ROUTES_MAX_MS || mains.every(loaded)) done();
    }, 100);
    return () => window.clearInterval(id);
  }, [router]);

  // Намерение: палец лёг на ссылку или курсор навёлся — готовим страницу.
  useEffect(() => {
    const warm = (e: Event) => {
      const p = inner(e.target);
      if (!p || warmed.current.has(p)) return;
      warmed.current.add(p);
      router.prefetch(p);
    };
    document.addEventListener("pointerdown", warm, { capture: true, passive: true });
    document.addEventListener("pointerover", warm, { capture: true, passive: true });
    window.addEventListener("popstate", beginHistoryNav);
    return () => {
      document.removeEventListener("pointerdown", warm, true);
      document.removeEventListener("pointerover", warm, true);
      window.removeEventListener("popstate", beginHistoryNav);
    };
  }, [router]);

  useEffect(() => {
    arriveNav();
  }, [pathname]);

  // Второстепенное: по две страницы, после главных и после первых видео.
  useEffect(() => {
    const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (save) return;
    let timer = 0;
    const run = () => {
      POSTERS.forEach((src) => {
        new Image().src = src;
      });
      const step = () => {
        const seen = [...document.querySelectorAll("main a[href]")].map(inner).filter((p): p is string => !!p);
        const next = [...new Set([...seen, ...[...BRIEF_HREFS, ...CALCULATOR_HREFS].map((h) => localizeHref(h))])]
          .filter((p) => !warmed.current.has(p))
          .slice(0, 2);
        if (!next.length) return;
        next.forEach((p) => {
          warmed.current.add(p);
          router.prefetch(p);
        });
        timer = window.setTimeout(step, 700);
      };
      timer = window.setTimeout(step, 2500);
    };
    if (mainsReady.current) run();
    else window.addEventListener(MAINS_EVENT, run, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(MAINS_EVENT, run);
    };
  }, [router, pathname]);

  return <div className="nav-wait" aria-hidden="true" />;
}

const MAINS_EVENT = "hdkv:mains-ready";
