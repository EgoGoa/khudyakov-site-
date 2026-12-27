"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useRef, useState } from "react";
import { useCleanPathname } from "@/lib/use-clean-pathname";
import { serviceMeta, serviceOrder, slugToKey } from "@/lib/service-content";
import { ringOf, siblingsOf } from "@/components/home/direction/siblings";
import { NeonChevron } from "@/components/home/ServicePicker";
import { queueChapterHop } from "@/lib/page-hop";
import { guardNavigation } from "@/lib/sure-nav";
import { SHORT } from "@/components/layout/PageBar";
import { closeSearch, openSearch } from "@/lib/site-search";
import { SearchGlyph } from "@/components/layout/SiteSearch";
import { BOOT, useBootStage } from "@/lib/boot-sequence";

// Остров внизу экрана (Егор, 2026-10-10): на телефоне волна · 🔍 · ‹ SMM 2/4 ›
// · сфера; на компьютере (2026-10-24) сфера вернулась в колонку Vibe, а поиск
// встал справа от страницы: волна · ‹ SMM 2/4 › · 🔍 — края одной ширины.
// Волна голосового ассистента встроена в левый край, по центру — страница и
// стрелки к соседним. На телефоне стоя — полоса на всю ширину, на компьютере —
// тонкий остров по центру внизу. Волна и сфера остаются своими элементами
// (VoiceAssistant, VibeRail) и встают в гнёзда острова через CSS. Стрелки остров рисует сам, с той же логикой, что PageSideNav и
// FormatSideNav (те живут внутри слоя страницы и не могут встать поверх
// острова) — на телефоне стоя прежние стрелки спрятаны (globals.css).
//
// Остров стоит по центру волны: её положение меряется живьём и кладётся в
// --wave-cy (расстояние от низа экрана до центра волны), ширина — в --wave-w.
// У телефона боком острова нет.

// Сама волна, без приглашения «Управляй сайтом голосом» над ней: иначе
// центр считался бы по волне вместе с приглашением, и остров уезжал вверх.
const WAVE = ".voice-dock-corner .voice-sphere";

function useDockMetrics() {
  const [hasWave, setHasWave] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    let ro: ResizeObserver | null = null;
    let seen: Element | null = null;
    const apply = () => {
      const dock = document.querySelector(WAVE);
      const r = dock?.getBoundingClientRect();
      const ok = !!r && r.height > 0;
      setHasWave(ok);
      if (ok) {
        root.style.setProperty("--wave-cy", `${Math.round(window.innerHeight - (r.top + r.height / 2))}px`);
        root.style.setProperty("--wave-w", `${Math.round(r.width)}px`);
      }
    };
    const tick = () => {
      const dock = document.querySelector(WAVE);
      if (dock && dock !== seen) {
        seen = dock;
        ro?.disconnect();
        ro = new ResizeObserver(apply);
        ro.observe(dock);
      }
      apply();
    };
    tick();
    const id = window.setInterval(tick, 700);
    window.addEventListener("resize", apply);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("resize", apply);
      ro?.disconnect();
    };
  }, []);
  return hasWave;
}

/** Компьютер и планшет (Егор, 2026-12-26): остров не ложится на цифры первого экрана —
 *  пока они в его полосе, он с волной гаснет (globals.css, data-island-away),
 *  прокрутили дальше — возвращается. Без слушателей прокрутки: за полосой
 *  следит IntersectionObserver. */
function useClearOfStats(pathname: string) {
  useEffect(() => {
    const root = document.documentElement;
    let io: IntersectionObserver | null = null;
    const over = new Set<Element>();
    const setup = () => {
      io?.disconnect();
      over.clear();
      root.removeAttribute("data-island-away");
      const stats = document.querySelectorAll("[data-hero-stat]");
      const r = document.querySelector(".bottom-island")?.getBoundingClientRect();
      if (!stats.length || !r?.height || !window.matchMedia("(min-width: 640px)").matches) return;
      const top = Math.max(0, Math.round(r.top) - 6);
      const bottom = Math.max(0, Math.round(window.innerHeight - r.bottom) - 6);
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => (e.isIntersecting ? over.add(e.target) : over.delete(e.target)));
          root.toggleAttribute("data-island-away", over.size > 0);
        },
        { rootMargin: `-${top}px 0px -${bottom}px 0px` },
      );
      stats.forEach((s) => io!.observe(s));
    };
    setup();
    // Остров встаёт на своё место, когда померена волна (useDockMetrics).
    const late = window.setTimeout(setup, 1500);
    window.addEventListener("resize", setup);
    return () => {
      window.clearTimeout(late);
      window.removeEventListener("resize", setup);
      io?.disconnect();
      root.removeAttribute("data-island-away");
    };
  }, [pathname]);
}

type Hop = { href: string; label: string; onClick?: () => void };

/** Соседние страницы — те же, что у боковых стрелок. */
function hopsFor(path: string): { prev: Hop; next: Hop; kind: "page" | "format" } | null {
  const parts = path.split("/").filter(Boolean);
  const key = parts[0] ? slugToKey(parts[0]) : null;
  if (!key) return null;
  if (parts.length === 1) {
    const i = serviceOrder.indexOf(key);
    const n = serviceOrder.length;
    const hop = (k: (typeof serviceOrder)[number]): Hop => ({
      href: `/${serviceMeta[k].slug}`,
      label: serviceMeta[k].label,
      onClick: () => {
        queueChapterHop(key, serviceMeta[k].slug);
        guardNavigation(`/${serviceMeta[k].slug}`);
      },
    });
    return { prev: hop(serviceOrder[(i - 1 + n) % n]), next: hop(serviceOrder[(i + 1) % n]), kind: "page" };
  }
  if (parts.length !== 2) return null;
  const pair = siblingsOf(key, parts[1]);
  return pair ? { ...pair, kind: "format" } : null;
}

function Arrow({ hop, side, kind }: { hop: Hop; side: "prev" | "next"; kind: "page" | "format" }) {
  const prev = side === "prev";
  const noun = kind === "page" ? (prev ? "Предыдущая страница" : "Следующая страница") : prev ? "Предыдущий формат" : "Следующий формат";
  return (
    <Link
      href={hop.href}
      scroll={kind === "format"}
      onClick={hop.onClick}
      aria-label={`${noun}: ${hop.label}`}
      className="bottom-island__arrow"
    >
      <span className="page-nav-arrow-pulse">
        <NeonChevron flip={prev} className="h-8 w-8" />
      </span>
    </Link>
  );
}

// Страницы вне разделов: стрелок нет, поэтому в центре — короткое название.
const PLAIN: Record<string, string> = {
  works: "Работы",
  calculator: "Калькулятор",
  brief: "Бриф",
  offer: "Лендинг",
  bonus: "Подарок",
  cabinet: "Кабинет",
  privacy: "Политика",
  terms: "Условия",
};

/** Подпись по центру: где посетитель и какая это страница по счёту. */
function labelFor(path: string): { name: string; pos?: string } | null {
  const parts = path.split("/").filter(Boolean);
  const key = parts[0] ? slugToKey(parts[0]) : null;
  if (!key) return PLAIN[parts[0]] ? { name: PLAIN[parts[0]] } : null;
  if (parts.length === 1) {
    return { name: SHORT[key], pos: `${serviceOrder.indexOf(key) + 1}/${serviceOrder.length}` };
  }
  const ring = ringOf(key);
  const i = ring.findIndex((s) => s.href === path);
  if (i < 0) return { name: SHORT[key] };
  return { name: SHORT[key], pos: `${i + 1}/${ring.length}` };
}

// Задержка наведения: остров раскрывается сразу, но не от случайного
// пролёта курсора мимо лупы.
const HOVER_OPEN_MS = 120;

function SearchButton({ on, place }: { on: boolean; place: "start" | "end" }) {
  const timer = useRef(0);
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => cancel, []);
  const searchOpen = () => !!document.querySelector(".site-search[data-open]");
  return (
    <button
      type="button"
      // Правая лупа (компьютер) на раскрытом поиске закрывает его.
      onClick={() => {
        cancel();
        if (place === "end" && searchOpen()) closeSearch();
        else openSearch();
      }}
      // Наведение на лупу в острове (мышь) сразу раскрывает остров в строку.
      onPointerEnter={(e) => {
        if (place !== "end" || e.pointerType !== "mouse") return;
        cancel();
        timer.current = window.setTimeout(() => !searchOpen() && openSearch(), HOVER_OPEN_MS);
      }}
      onPointerLeave={cancel}
      aria-label="Поиск по сайту"
      className={`bottom-island__btn bottom-island__search bottom-island__search--${place}${on ? " is-on" : ""}`}
    >
      <SearchGlyph className="h-[calc(18*var(--s))] w-[calc(18*var(--s))]" />
    </button>
  );
}

export default function BottomIsland() {
  const pathname = useCleanPathname();
  const hasWave = useDockMetrics();
  useClearOfStats(pathname);
  // Поиск проявляется после волны и сферы, сразу на своём месте (Егор,
  // 2026-10-10): гнездо волны стоит с первого кадра, ничего не сдвигается.
  const voiceOn = useBootStage(BOOT.voice);
  if (pathname.startsWith("/admin")) return null;
  const label = labelFor(pathname);
  const hops = hopsFor(pathname);

  return (
    <div
      className="bottom-island"
      data-wave={hasWave ? "" : undefined}
      // Страница с обычной прокруткой: строки уходят в тень над островом (globals.css).
      data-plain={!hops && !pathname.startsWith("/brief/") ? "" : undefined}
    >
      <div className="bottom-island__side">
        {/* Гнездо волны: сама волна — своим элементом (VoiceAssistant),
            CSS ставит её ровно сюда. */}
        <span className="bottom-island__slot" aria-hidden="true" />
        {/* Телефон: поиск рядом с волной. */}
        <SearchButton on={voiceOn} place="start" />
      </div>
      <div className="bottom-island__center">
        {hops && <Arrow hop={hops.prev} side="prev" kind={hops.kind} />}
        {label && (
          <span className="bottom-island__label" aria-hidden="true">
            <b>{label.name}</b>
            {label.pos && <span>{label.pos}</span>}
          </span>
        )}
        {hops && <Arrow hop={hops.next} side="next" kind={hops.kind} />}
      </div>
      <div className="bottom-island__tail">
        {/* Телефон: гнездо сферы вайб-меню (VibeRail ставит её сюда через CSS). */}
        <span className="bottom-island__slot bottom-island__slot--orb" aria-hidden="true" />
        {/* Компьютер: поиск в правом краю, зеркально волне. */}
        <SearchButton on={voiceOn} place="end" />
      </div>
    </div>
  );
}
