"use client";

import { caseByWork } from "@/lib/cases";
import { useBootPreload } from "@/lib/boot-sequence";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "@/i18n/navigation";
import { tr } from "@/i18n/tr";
import { AnimatePresence, motion } from "framer-motion";
import Container from "@/components/ui/Container";
import Reveal from "@/components/ui/Reveal";
import Appear, { useChapterActive } from "@/components/ui/Appear";
import BlockMedia from "@/components/home/direction/BlockMedia";
import { BEAT, EASE as MOTION_EASE, STAGGER, WIN, WIN_DIM } from "@/lib/motion";
import Eyebrow from "@/components/ui/Eyebrow";
import { CloseIcon } from "@/components/ui/Icons";
import LeadModal from "@/components/home/LeadModal";
import TeamAskCard from "@/components/home/TeamAskCard";
import Accent from "@/components/home/direction/Accent";
import { TEAM } from "@/lib/team";
import { useService } from "@/lib/service-context";
import { worksByCategory } from "@/lib/service-content";
import type { Work } from "@/lib/types";
import { openLead } from "@/lib/lead";
import { pageParams, trackGoal } from "@/lib/ym";
import MobileClose from "@/components/ui/MobileClose";
import { EYEBROW, CHAPTER_INTRO } from "@/lib/typography";

// Self-hosted now (was img.youtube.com/vi/.../maxresdefault.jpg with a
// hqdefault fallback for videos missing a maxres thumbnail) — one less
// third-party origin the grid has to reach just to paint static thumbnails.
const workThumb = (youtubeId: string) => `/images/works/${youtubeId}.jpg`;

// Chapter tiles used to autoplay a YouTube iframe as their background — up
// to four full embedded players mounted at once (see chapterEverActive
// below). A local mp4 loop is a fraction of that weight: no player chrome,
// no third-party script, no per-embed network round-trips. Where we already
// have the work's own footage self-hosted (the same files the direction
// pages use for their hero/section backgrounds), we play that muted loop
// instead; a work without a local file falls back to its static thumbnail
// rather than paying for a YouTube embed just to sit still in a 2×2 grid.
const WORK_VIDEO: Record<string, string> = {
  HC5SMCQuoms: "showreel-2026-hero", // AI-шоурил 2026
  nxKCmw16vbU: "showreel24", // Шоурил 2024
  WKuMmgTUoRA: "showreel-2021-hero", // Шоурил 2021 · реклама
  "4yyRujtEtvA": "showreel-2018-hero", // Шоурил 2018–2019
  iaHvMPD9xQs: "carpoint", // Имиджевое промо CARPOINT
  zo0YyrkyI7w: "designbattle", // Батл дизайнеров · Лига дизайнеров
  O0hXaBeKF3k: "artrussia", // ART from Russia
  "4Aj7F2Nz7BM": "belykit-32", // БЕЛЫЙ КИТ · 32 оттенка белого
  Vssrdgfc_nI: "belykit-hero", // БЕЛЫЙ КИТ · Герой
  eTCJAyq91dY: "bitcoin", // Арт-промо · Bitcoin
  ChdRTxmaFkM: "surfcoffee", // Surf Coffee® · «Делаем красиво»
  "08xxA0RpjCU": "art99", // Арт-фильм «99»
  VSvzGCTaKDg: "surftrash", // SURF · Треш-Фреш, 3 серия
  _0ATM3z0rEQ: "surfcoffee-chel", // Surf Coffee Челябинск
  "04cOzeUw3A4": "elovoe", // Имиджевый фильм · отель ELOVOE
  U4eC0MxLHe8: "uraltrubodetal", // ОАО «УралТрубоДеталь»
  qCMME_ZRnu0: "ivella", // Имиджевый фильм «Ивелла»
  "6faTn2p6O4E": "atomus", // Корпоративный фильм · ATOMUS GROUP
  "6up7b9Slc2s": "amsarveda", // AMSARVEDA · Гоа
  dG75H7jiYq8: "zhksolo", // ЖК SOLO
  "Xp3-jI6KOf0": "maya", // Art Music Video · MAYA
  fKODIj4svZU: "zenfactory", // ZEN FACTORY · промо
  znxECfyxtX0: "profilactika", // PROFILACTIKA · моушн-промо
  xnb_uuddJpA: "smetchiki", // Школа сметчиков
  LJI_uG5nKEQ: "rosalyans", // Проморолик · «Росальянс»
  FtwaFzYvwkc: "rustech", // РУСТЕХ · 3D-трекинг и инфографика
  C6LmeiF9taA: "infographics", // Инфографика · школа иностранных языков
  o4BJlevuewU: "turbina", // Презентационный фильм «ТУРБИНА»
};
const workVideo = (id: string) => (WORK_VIDEO[id] ? `/video/works/${WORK_VIDEO[id]}.mp4` : null);

const ALL = "Все работы";
// Первая вкладка формата: в ней одна свежая работа с разбором на карточке.
const NEW = "Новые";
const ALL_SPHERES = "Все сферы";
// С чего открывается каталог /works: шесть работ из разных сфер, в этом порядке.
const BEST = "Сильные работы";
const BEST_IDS = [
  "o4BJlevuewU", // «ТУРБИНА»
  "04cOzeUw3A4", // отель ELOVOE
  "qCMME_ZRnu0", // «Ивелла»
  "esFKWcX1wIM", // медцентр VITOM
  "dG75H7jiYq8", // ЖК SOLO
  "iaHvMPD9xQs", // CARPOINT
];

// Segmented pill version of a filter axis, used inside a cinematic chapter.
// Only the first VISIBLE_SEGMENTS options are shown; the rest live behind a
// "+n" pill that expands in place, so thirteen formats do not eat half the
// screen but none of them are unreachable.
const VISIBLE_SEGMENTS = 7;

function SegmentedAxis({
  label,
  options,
  value,
  onChange,
  featured,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (next: string) => void;
  featured?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  // Keep the selected option on screen even when it lives in the overflow.
  const head = options.slice(0, VISIBLE_SEGMENTS);
  const tail = options.slice(VISIBLE_SEGMENTS);
  const shown = expanded || head.includes(value) ? head : [...head.slice(0, -1), value];
  const rest = expanded ? tail : [];

  // Same transparent .btn-neon pill used everywhere on the site — its
  // running-light border spins on its own timer per tab (.tab-neon-row +
  // --tab-delay stagger them so they don't spin in unison), and hovering
  // one freezes it bright while .tab-neon-row's CSS dims and pauses the
  // rest (globals.css).
  const pillClass = (isActive: boolean, index: number, isFeatured = false) =>
    `btn-neon tab-neon rounded-[calc(14*var(--s))] px-3 py-1.5 font-display text-[calc(11*var(--s))] uppercase tracking-wide leading-none transition ${
      isFeatured ? "new-tab text-white" : isActive ? "text-white" : "text-paper/60"
    }`;
  const pillStyle = (index: number) => ({ "--tab-delay": `${(index % 4) * 0.9}s` }) as CSSProperties;

  return (
    <div>
      <div className={`${EYEBROW} text-white`}>{label}</div>
      <div className="tab-neon-row mt-2.5 flex flex-wrap gap-2">
        {[...shown, ...rest].map((option, i) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            aria-pressed={value === option}
            className={pillClass(value === option, i, option === featured)}
            style={pillStyle(i)}
          >
            {option === featured && <span className="new-tab-dot" aria-hidden="true" />}
            {option}
          </button>
        ))}
        {tail.length > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className={pillClass(false, shown.length + rest.length)}
            style={pillStyle(shown.length + rest.length)}
          >
            {expanded ? "Свернуть" : `+${tail.length}`}
          </button>
        )}
      </div>
    </div>
  );
}

// Одна ось фильтра: подпись + плоский список значений через слэш.
function FilterAxis({
  label,
  options,
  value,
  onChange,
  featured,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (next: string) => void;
  featured?: string;
}) {
  return (
    <div>
      <div className="font-sans text-sm font-semibold text-white">{label}</div>
      <div className="mt-3 font-display text-[calc(11*var(--s))] uppercase leading-[1.75] tracking-[0.1em] sm:text-xs">
        {options.map((option, i) => (
          <span key={option}>
            {i > 0 && <span className="mx-1.5 text-paper/20">/</span>}
            <button
              onClick={() => onChange(option)}
              className={`transition-colors duration-300 ${
                value === option
                  ? "text-glow [text-shadow:0_0_14px_rgba(0,210,255,0.5)]"
                  : option === featured
                    ? "font-bold text-[#ff6a3d] [text-shadow:0_0_14px_rgba(255,79,216,0.55)]"
                    : "text-paper/55 hover:text-paper"
              }`}
            >
              {option === featured && <span className="new-tab-dot mr-1.5" aria-hidden="true" />}
              {option}
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

// How many cards are on screen before the visitor asks for more. The tiles are
// full-width 16:9 frames and the catalogue is ~80 items, so this is a count
// limit rather than the previous height clamp — it also keeps the page from
// requesting 80 thumbnails on first paint.
const PAGE_SIZE = 8;

function allCategories(work: Work) {
  return work.tags?.length ? [work.category, ...work.tags] : [work.category];
}

function formatDuration(seconds?: number) {
  if (!seconds) return null;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// «1 работа», «2 работы», «5 работ» — обычные русские правила для счётного
// существительного.
function plural(count: number) {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return "РАБОТ";
  if (mod10 === 1) return "РАБОТА";
  if (mod10 >= 2 && mod10 <= 4) return "РАБОТЫ";
  return "РАБОТ";
}


// Карточка вкладки «Новые»: слева окошко видео — точь-в-точь как плитки
// шоурилов под ним (тот же размер, пропорции и скругление), справа — коротко
// о проекте. Без рамки, подложки и свечения: чистый минимализм.
function FeaturedCase({
  work,
  tight,
  limit,
  withVideo,
  preload,
  onWatch,
  onTalk,
}: {
  work: Work;
  tight: boolean;
  limit: boolean;
  withVideo: boolean;
  preload: "auto" | "none" | "metadata";
  onWatch: () => void;
  onTalk: () => void;
}) {
  const cs = work.caseStudy!;
  const story = caseByWork(work.id);
  const video = withVideo ? workVideo(work.id) : null;
  const stats = [
    { label: "Срок производства", value: cs.production },
    { label: "Стоимость", value: cs.budget },
  ];
  return (
    <motion.div
      initial={limit ? { opacity: 0, y: 24 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: MOTION_EASE }}
      className="mb-5 mt-3 grid grid-cols-1 items-center gap-5 sm:gap-6 lg:grid-cols-2"
    >
      <button
        type="button"
        onClick={onWatch}
        aria-label={`Смотреть: ${work.title}`}
        className={`group relative w-full cursor-pointer overflow-hidden rounded-2xl bg-ink-soft ${
          !limit
            ? "aspect-[16/10]"
            : `aspect-[4/3] sm:aspect-video ${tight ? "lg:aspect-auto lg:h-[max(200px,calc((100svh-400px)*0.45))]" : "lg:aspect-[16/7]"}`
        }`}
      >
        {video ? (
          <video
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            src={video}
            poster={workThumb(work.youtubeId!)}
            autoPlay
            muted
            loop
            playsInline
            preload={preload}
            aria-hidden="true"
            tabIndex={-1}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={workThumb(work.youtubeId!)} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink/60 text-paper backdrop-blur-sm">▶</span>
        </span>
      </button>

      <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
        <div>
          <div className="kw font-display text-[calc(10*var(--s))] uppercase tracking-[0.18em]">Новый кейс</div>
          <h3 className="mt-2 font-display text-lg uppercase leading-[1.1] tracking-tight text-white sm:text-xl">
            {work.title.replace(/\s\S+$/, "")} <span className="kw">{work.title.split(" ").pop()}</span>
          </h3>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          {stats.map((s) => (
            <div key={s.label}>
              <div className="font-display text-[calc(9*var(--s))] uppercase tracking-[0.14em] text-white">{s.label}</div>
              <div className="mt-1 bg-gradient-to-r from-[#ff4fd8] to-[#ff6a3d] whitespace-nowrap bg-clip-text font-display text-base text-transparent sm:text-lg">
                {s.value}
              </div>
            </div>
          ))}
        </div>
        <ul className="grid gap-1 font-sans text-[calc(13*var(--s))] font-bold leading-snug text-white">
          {cs.features.slice(0, 3).map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button type="button" onClick={onWatch} className="btn-neon inline-flex items-center gap-1.5 !px-5 !py-2.5 !text-[calc(11*var(--s))]">
            <span aria-hidden="true">▶</span>
            Смотреть
          </button>
          <button
            type="button"
            onClick={onTalk}
            className="btn-neon inline-flex items-center !px-5 !py-2.5 !text-[calc(11*var(--s))]"
            style={{ "--btn-neon-delay": "1.8s" } as CSSProperties}
          >
            Хочу так же
          </button>
          {story && (
            <Link href={`/works/${story.slug}`} className="case-more">Как это сняли →</Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/** Замена Reveal без анимации — для страницы каталога. */
function Still({ children }: { children: ReactNode; delay?: number }) {
  return <div>{children}</div>;
}

// `bare` drops the section's own eyebrow/heading and outer padding: on the
// service pages this block is rendered inside a CinematicSection that already
// supplies the chapter number and title, so its own would be a duplicate.
//
// `limit` caps the grid at a fixed number of tiles and hides "показать ещё" —
// on the cinematic pages the chapter has to fit one screen exactly, with no
// scrolling of its own, so it shows a filtered four rather than a catalogue.
// The full catalogue lives on /works, which has no such constraint.
export default function Works({
  bare = false,
  // Глава отдаёт нижнюю полосу окошку услуги (footer): высота плиток
  // считается от высоты экрана — на большом экране плитки крупнее, на
  // 900px ровно столько, чтобы окошко осталось на экране.
  tight = false,
  limit,
  filtersAside,
}: { bare?: boolean; limit?: number; filtersAside?: ReactNode; tight?: boolean } = {}) {
  const bootPreload = useBootPreload();
  const { active: activeService } = useService();
  const works = worksByCategory[activeService];
  const hasNew = works.some((w) => w.isNew);
  // Основные рубрики идут в том порядке, в котором сгруппированы работы в
  // data.ts; рубрики, встречающиеся только как доп. тег, добавляются в конец,
  // чтобы тег на одной карточке не выдёргивал рубрику в начало списка.
  const categories = useMemo(() => {
    const primary: string[] = [];
    works.forEach((w) => {
      if (!primary.includes(w.category)) primary.push(w.category);
    });
    const extra: string[] = [];
    works.forEach((w) =>
      w.tags?.forEach((t) => {
        if (!primary.includes(t) && !extra.includes(t)) extra.push(t);
      })
    );
    return [...(hasNew ? [NEW] : []), ALL, ...primary, ...extra];
  }, [works, hasNew]);
  // Сферы упорядочены по числу работ: сначала то, чем агентство занимается
  // чаще всего, — в data.ts порядок задан форматами, и сферы там перемешаны.
  const spheres = useMemo(() => {
    const count = new Map<string, number>();
    works.forEach((w) => {
      if (w.sphere) count.set(w.sphere, (count.get(w.sphere) ?? 0) + 1);
    });
    const sorted = Array.from(count.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ru"))
      .map(([name]) => name);
    return sorted.length ? [ALL_SPHERES, ...sorted] : [];
  }, [works]);
  const best = useMemo(() => BEST_IDS.flatMap((id) => works.find((w) => w.id === id) ?? []), [works]);
  const startFilter = !limit && best.length ? BEST : hasNew ? NEW : ALL;
  const [filter, setFilter] = useState(startFilter);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sphere, setSphere] = useState(ALL_SPHERES);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [leadOpen, setLeadOpen] = useState(false);

  // Chapter tiles autoplay a video embed each — mounting all of them the
  // moment the page loads (this chapter sits off-stage but still mounted,
  // see CinematicStage) was pulling in four YouTube players before the
  // visitor had scrolled anywhere near them. Gate on the chapter having
  // actually been on stage at least once instead, and keep it mounted after
  // that rather than tearing the players down every time it steps off stage
  // again (that would restart the loop on every return visit).
  const chapterActive = useChapterActive();
  const [chapterEverActive, setChapterEverActive] = useState(chapterActive);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- latches true once a chapter has been on stage; never flips back, so it can't cascade
    if (chapterActive) setChapterEverActive(true);
  }, [chapterActive]);

  // BEAT.content (2.65s) is the chapter's own cinematic entrance pause —
  // meant to run once, the first time these tiles ever appear, so the
  // header gets its moment before the grid shows up. Every re-mount past
  // that (switching the format/sphere filter, which swaps `shown` via
  // AnimatePresence's popLayout) was paying that same 2.65s wait again
  // before the new tiles faded in — read as the grid hanging, not as a
  // deliberate pause. `hasEntered` latches true right after first mount, so
  // only that very first reveal keeps the long beat; a filter change after
  // that gets a near-instant stagger instead.
  const hasEntered = useRef(false);
  useEffect(() => {
    hasEntered.current = true;
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resets filters when the active service changes, not derivable during this render
    setFilter(startFilter);
    setSphere(ALL_SPHERES);
  }, [activeService, startFilter]);

  // Две оси независимы и складываются: формат И сфера.
  const filtered = useMemo(
    () =>
      filter === BEST && sphere === ALL_SPHERES ? best : works.filter(
        (w) =>
          (filter === ALL || filter === BEST || (filter === NEW ? w.isNew : allCategories(w).includes(filter))) &&
          (sphere === ALL_SPHERES || w.sphere === sphere)
      ),
    [best, filter, sphere, works]
  );

  // Collapse back to the first page whenever the visible set changes, so the
  // section never stays 80 tiles tall after the visitor switches filters.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- collapses back to page one whenever the filters change (see comment above)
    setVisible(PAGE_SIZE);
  }, [filter, sphere, activeService]);

  // Ссылка с первого экрана (/works?work=<id>): сразу открываем этот фильм,
  // под ним — весь каталог, а не вкладка «Новые».
  useEffect(() => {
    if (limit) return;
    const id = new URLSearchParams(window.location.search).get("work");
    if (!id || !works.some((w) => w.id === id)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- адрес известен только в браузере
    setFilter(ALL);
    setActiveId(id);
  }, [limit, works]);

  const shown = filtered.slice(0, limit ?? visible);
  // Во вкладке «Новые» под кейсом идут два шоурила — как раньше в сетке.
  const isBest = filter === BEST && sphere === ALL_SPHERES;
  const isNewTab = filter === NEW && !!shown[0]?.caseStudy;
  const lead = (isNewTab || isBest) && shown[0]?.caseStudy ? shown[0] : null;
  const showAll = () => {
    setFilter(ALL);
    setSphere(ALL_SPHERES);
  };
  const tiles = isNewTab
    ? works.filter((w) => w.category === "Шоурилы" && workVideo(w.id)).slice(0, 2)
    : lead
      ? shown.slice(1)
      : shown;
  const hasMore = !limit && filtered.length > shown.length;

  const active = works.find((w) => w.id === activeId) ?? null;

  // Цель Метрики: открыли фильм — кнопкой, плиткой или по ссылке ?work=.
  useEffect(() => {
    if (activeId) trackGoal("case_open", { case: activeId, ...pageParams() });
  }, [activeId]);

  useEffect(() => {
    if (!activeId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId]);

  // Страница /works: содержание видно сразу, без ожидания скриптов. В главе на
  // разделе появление прежнее.
  const Block = bare ? Reveal : Still;

  return (
    <section id={bare ? undefined : "works"} className={bare ? "" : "relative py-10 sm:py-14"}>
      {!bare && (
        // Полный каталог раньше стоял на голом сквозном портрете
        // (BackgroundFX) без своей подложки — единственная страница такого
        // калибра без кинематографичного фона. Чистый фирменный градиент
        // сайта (маджента→циан, тот же, что в навигации), без фото: любой
        // стоковый кадр здесь спорил бы с реальными кадрами работ в сетке
        // ниже, а каталог не принадлежит одному направлению, чтобы брать
        // его акцент.
        <BlockMedia media={{ gradient: { from: "#ff4fd8", to: "#00d2ff" }, intensity: "medium" }} />
      )}
      <Container className={bare ? "!px-0" : ""}>
        {!bare && (
          <>
            <Block>
              <Eyebrow index="01" label="Работы" />
              <h1 className="chapter-neon-warm break-words font-display text-[1.688rem] uppercase leading-[1.09] tracking-tight text-paper sm:text-[2.025rem] md:text-[2.7rem]">
                Всё, что мы <span className="kw">уже сняли</span>
              </h1>
              <p className={`mt-5 max-w-2xl ${CHAPTER_INTRO}`}>
                Реклама, шоурилы, 3D и моушн — <Accent>79 работ с фильтром по формату и сфере</Accent>,
                а не общий каталог на глаз.
              </p>
            </Block>
            <Block delay={0.08}>
              <div className="mt-8 max-w-sm">
                <TeamAskCard
                  compact
                  member={TEAM.egor}
                  question="Не нашли похожий проект?"
                  pitch="Покажу похожие работы в портфолио и подскажу формат под вашу задачу."
                  actionLabel="Обсудить с Егором"
                  href="/brief/content"
                />
              </div>
            </Block>
          </>
        )}

        {works.length === 0 ? (
          <Block delay={0.05}>
            <p className="mt-8 max-w-lg text-sm leading-relaxed text-paper/50">
              Портфолио по этому направлению скоро появится здесь.
            </p>
          </Block>
        ) : (
          <>
            {!limit && (
              <Block delay={0.05}>
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 font-display text-xs uppercase tracking-[0.1em] text-paper">
                  <button
                    type="button"
                    onClick={() => setFiltersOpen((v) => !v)}
                    aria-expanded={filtersOpen}
                    aria-controls="works-filters"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-paper/25 px-5 uppercase transition-colors hover:border-paper/60"
                  >
                    Фильтры
                    <span aria-hidden="true">{filtersOpen ? "−" : "+"}</span>
                  </button>
                  {isBest || filter === NEW ? (
                    <button type="button" onClick={showAll} className="min-h-11 uppercase underline underline-offset-4">
                      Показать все работы: {works.length}
                    </button>
                  ) : (
                    <span>
                      {filtered.length} {plural(filtered.length)}
                      {[filter, sphere].filter((v) => v !== ALL && v !== BEST && v !== ALL_SPHERES).map((v) => (
                        <span key={v} className="text-paper/60"> · {v}</span>
                      ))}
                    </span>
                  )}
                </div>
              </Block>
            )}

            {/* Две оси фильтра плоскими списками через слэш, как в референсе,
                а не капсулами: при 13 рубриках капсулы занимают четыре строки.
                В режиме главы (`limit`) обе оси идут одной строкой без верхней
                линейки — иначе фильтры съедают половину экрана. */}
            {(limit || filtersOpen) && (
            <Block delay={0.1}>
              <div id={limit ? undefined : "works-filters"} className={limit
                ? "flex flex-wrap items-end justify-between gap-x-8 gap-y-4"
                : "mt-8 grid gap-8 border-t border-paper/10 pt-6 lg:grid-cols-2 lg:gap-10"}>
                {limit ? (
                  // In a chapter only the format axis is offered: two axes of
                  // pills is more control than one screen can carry, and the
                  // sphere axis is still there on /works.
                  <Appear from="left" delay={BEAT.controls}>
                  <SegmentedAxis
                    label="По формату"
                    options={categories}
                    value={filter}
                    onChange={setFilter}
                    featured={hasNew ? NEW : undefined}
                  />
                  </Appear>
                ) : (
                  <>
                    <FilterAxis
                      label="По формату"
                      options={categories}
                      value={filter}
                      onChange={setFilter}
                      featured={hasNew ? NEW : undefined}
                    />
                    {spheres.length > 0 && (
                      <FilterAxis
                        label="По сферам"
                        options={spheres}
                        value={sphere}
                        onChange={setSphere}
                      />
                    )}
                  </>
                )}
                {limit && filtersAside && <Appear from="right" delay={BEAT.controls}>{filtersAside}</Appear>}
              </div>
            </Block>
            )}

            {/* The chapter variant (`limit`) is a 2x2 of tiles inside a pinned,
                one-screen chapter, so on a short laptop it gives its own gaps
                back rather than letting the bottom row be cropped by the fold.
                The full /works catalogue below has a whole page to run down
                and needs no such thing. */}
            {lead && (
              <FeaturedCase
                work={lead}
                tight={tight}
                limit={!!limit}
                withVideo={chapterEverActive}
                preload={bootPreload}
                onWatch={() => setActiveId(lead.id)}
                onTalk={() => (limit ? setLeadOpen(true) : openLead("/brief/content"))}
              />
            )}
            <div className={limit
              // The width cap is what keeps the bottom row on screen on a
              // wide-but-short laptop (1366x768 is the usual one): the tiles
              // are 16:9, so every extra pixel of width costs nine sixteenths
              // of a pixel of height on both rows at once. Capping the grid
              // — not the chapter — leaves the heading and filters full width.
              ? "mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 [@media(max-height:860px)]:mt-2 [@media(max-height:860px)]:sm:gap-4 [@media(max-height:820px)]:mx-auto [@media(max-height:820px)]:max-w-[calc(860*var(--s))]"
              : "mt-10 grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2"}>
              {/* In chapter mode each tile carries its own two actions, so it is
                  a plain container rather than one big button — a button cannot
                  legally contain other buttons or links. */}
              <AnimatePresence mode="popLayout" initial={limit ? undefined : false}>
                {tiles.map((work, index) => (
                  <motion.div
                    key={work.id}
                    layout
                    initial={{ opacity: 0, y: 24, x: limit ? (index % 2 ? 40 : -40) : 0 }}
                    animate={{ opacity: 1, y: 0, x: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.18 } }}
                    transition={{
                      duration: limit ? 0.8 : 0.5,
                      // In a chapter the four tiles arrive in a clear sequence
                      // rather than as a block: left, right, left, right.
                      delay: limit
                        ? hasEntered.current
                          ? index * 0.05
                          : BEAT.content + index * STAGGER.normal
                        : Math.min((index % PAGE_SIZE) * 0.05, 0.35),
                      ease: MOTION_EASE,
                    }}
                    onClick={() => setActiveId(work.id)}
                    role="button"
                    tabIndex={0}
                    aria-label={`Смотреть: ${work.title}`}
                    onKeyDown={(e) => {
                      if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        setActiveId(work.id);
                      }
                    }}
                    className={`group relative overflow-hidden rounded-2xl bg-ink-soft text-left transition-shadow duration-300 hover:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85),0_0_50px_-12px_rgba(0,210,255,0.3)] ${
                      limit
                        ? // A plain 16:9 card in a 2×2 grid grows tall enough
                          // on wide desktop screens to push the second row
                          // past the fold of the pinned chapter (it can't
                          // scroll internally on desktop). Wider/shorter on
                          // lg+ keeps both rows on screen without shrinking
                          // the grid itself.
                          `aspect-[4/3] sm:aspect-video ${tight ? (isNewTab ? "lg:aspect-auto lg:h-[max(200px,calc((100svh-400px)*0.45))]" : "lg:aspect-auto lg:h-[max(224px,calc((100svh-400px)*0.56))]") : "lg:aspect-[16/7]"}`
                        : "aspect-[16/10]"
                    } cursor-pointer`}
                  >
                    {limit && work.youtubeId && chapterEverActive && workVideo(work.id) ? (
                      // Chapter tiles autoplay a muted loop instead of a
                      // static thumbnail — a self-hosted <video>, not a
                      // YouTube iframe: four of these mount at once (one per
                      // tile in the 2×2 grid), and four embedded YouTube
                      // players was the actual weight, not the looping idea
                      // itself. pointer-events-none so the click still
                      // reaches "Смотреть"/"Хочу так же" underneath.
                      <video
                        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.35] object-cover brightness-50 transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.42]"
                        src={workVideo(work.id)!}
                        poster={workThumb(work.youtubeId)}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload={bootPreload}
                        aria-hidden="true"
                        tabIndex={-1}
                      />
                    ) : (
                      <img
                        src={work.youtubeId ? workThumb(work.youtubeId) : ""}
                        alt=""
                        loading="lazy"
                        // В главе «Наши работы» кадры притушены вдвое (просьба Егора), чтобы
                        // названия и кнопки поверх читались; в каталоге /works — как были.
                        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05] ${limit ? "brightness-50" : ""}`}
                      />
                    )}
                    {/* Подписи лежат прямо на кадре, как в референсе, поэтому
                        затемняем только те полосы, где они стоят: сплошной
                        градиент по всей высоте читается как леттербокс. */}
                    <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-ink/75 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/90 via-ink/45 to-transparent" />

                    {!limit && (
                      <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <span className="flex h-14 w-14 scale-75 items-center justify-center rounded-full bg-ink/60 text-paper shadow-[0_0_28px_rgba(0,210,255,0.5)] backdrop-blur-sm transition-transform duration-300 group-hover:scale-100">
                          ▶
                        </span>
                      </span>
                    )}

                    <div className={`absolute bottom-4 gap-3 sm:bottom-5 ${
                      limit
                        ? "left-4 right-4 flex flex-col items-start sm:left-5 sm:right-5"
                        : "inset-x-4 flex flex-col items-start sm:inset-x-5"
                    }`}>
                      <div className="min-w-0 max-w-full">
                        {work.title && (
                          <div className={`truncate font-display uppercase tracking-[0.02em] text-paper ${limit ? "text-sm sm:text-base" : "text-xs sm:text-sm"}`}>
                            {work.title}
                          </div>
                        )}
                        {formatDuration(work.duration) && (
                          <div className={`mt-0.5 font-display tracking-[0.08em] text-paper/60 ${limit ? "text-xs" : "text-[calc(11*var(--s))]"}`}>
                            {formatDuration(work.duration)}
                          </div>
                        )}
                      </div>
                      <div className={`flex shrink-0 flex-wrap gap-1.5 ${
                        limit ? "mt-2 justify-start" : "justify-start"
                      }`}>
                        {/* Сфера — нейтральным чипом, чтобы не путать оси:
                            подсвеченные чипы = формат. */}
                        {work.sphere && !limit && (
                          <span className="rounded-full bg-paper/10 px-2.5 py-1 font-display text-[calc(9*var(--s))] uppercase tracking-[0.12em] text-paper/70 ring-1 ring-inset ring-paper/15 backdrop-blur-sm sm:text-[calc(10*var(--s))]">
                            {work.sphere}
                          </span>
                        )}
                        {(limit ? [work.category] : allCategories(work)).map((c) => (
                          <span
                            key={c}
                            className="rounded-full bg-glow/15 px-2.5 py-1 font-display text-[calc(9*var(--s))] uppercase tracking-[0.12em] text-glow ring-1 ring-inset ring-glow/30 backdrop-blur-sm sm:text-[calc(10*var(--s))]"
                          >
                            {c}
                          </span>
                        ))}
                      </div>

                      {/* Каталог /works: у работы есть разбор — ведём на него. */}
                      {!limit && caseByWork(work.id) && (
                        <Link
                          href={`/works/${caseByWork(work.id)!.slug}`}
                          onClick={(e) => e.stopPropagation()}
                          className="case-more -mx-1 -my-2"
                        >
                          Как это сняли →
                        </Link>
                      )}

                      {/* Own row, in normal flow rather than absolutely
                          pinned beside the caption — pinning them to a fixed
                          right-hand reserve was what made "Смотреть" collide
                          with "Хочу так же" on a narrower tile. Flat pills
                          (no .btn-3d) instead of the glass/bordered pair, so
                          they read as the two clear next steps rather than
                          matching the tags underneath them. */}
                      {limit && (
                        <div className="mt-2 flex w-full flex-wrap items-center gap-2 sm:mt-3 sm:gap-2.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveId(work.id);
                            }}
                            className="btn-neon inline-flex items-center gap-1.5 !px-5 !py-2.5 !text-[calc(11*var(--s))]"
                          >
                            <span aria-hidden="true">▶</span>
                            Смотреть
                          </button>
                          {/* Same flat/transparent .btn-neon pill as "Смотреть",
                              not the old solid-orange .btn-warm fill — Egor's
                              ask was for the two to read as siblings, not
                              "primary vs secondary". Staggered by half the
                              running-light's own cycle so the two don't spin
                              in lockstep (see --btn-neon-delay, globals.css). */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLeadOpen(true);
                            }}
                            className="btn-neon inline-flex items-center !px-5 !py-2.5 !text-[calc(11*var(--s))]"
                            style={{ "--btn-neon-delay": "1.8s" } as CSSProperties}
                          >
                            Обсудить
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {isBest && (
                // Шестая ячейка сетки: дальше — весь каталог.
                <button
                  type="button"
                  onClick={showAll}
                  className="flex min-h-[calc(120*var(--s))] flex-col items-center justify-center gap-2 rounded-2xl bg-[color:var(--flat-card-bg)] p-6 font-display uppercase text-paper transition-colors [border:var(--flat-card-border)] hover:border-paper/45"
                >
                  <span className="text-3xl">{works.length}</span>
                  <span className="text-xs tracking-[0.1em]">Показать все работы</span>
                </button>
              )}
            </div>

            {/* Оси складываются, поэтому пересечение вполне может быть пустым —
                например «Обучающие» + «Авто». */}
            {filtered.length === 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <p className="text-sm text-paper/50">
                  На этом пересечении фильтров работ нет.
                </p>
                <button
                  onClick={() => {
                    setFilter(ALL);
                    setSphere(ALL_SPHERES);
                  }}
                  className="rounded-[calc(14*var(--s))] border border-paper/15 px-4 py-1.5 font-display text-[calc(11*var(--s))] uppercase tracking-[0.12em] text-paper/70 transition-colors duration-300 hover:border-glow/60 hover:text-glow"
                >
                  Сбросить фильтры
                </button>
              </div>
            )}

            {hasMore && (
              <div className="mt-8 flex justify-center">
                <button
                  onClick={() => setVisible((v) => v + PAGE_SIZE)}
                  className="inline-flex items-center gap-2 rounded-[calc(14*var(--s))] border border-paper/15 px-6 py-2.5 font-display text-xs uppercase tracking-[0.15em] text-paper/70 transition-all duration-300 hover:border-glow/60 hover:text-glow hover:shadow-[0_0_16px_rgba(0,210,255,0.2)]"
                >
                  Показать ещё
                  <span className="font-display text-paper/40">
                    {filtered.length - shown.length}
                  </span>
                  <span className="inline-block">↓</span>
                </button>
              </div>
            )}
          </>
        )}
      </Container>

      {/* В портал на body: главы лежат внутри трансформированных слоёв, и
          fixed-окно рисовалось относительно блока, а не экрана — поэтому
          плеер «открывался сверху блока». На body он всегда по центру экрана
          поверх всего, с затемнением сайта. */}
      {typeof document !== "undefined" && createPortal(
      <AnimatePresence>
        {active && (
          <motion.div
            initial={WIN_DIM.initial}
            animate={WIN_DIM.animate}
            exit={WIN_DIM.exit}
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-10"
            onClick={() => setActiveId(null)}
          >
            <div className="site-scrim" aria-hidden="true" />
            <button
              onClick={() => setActiveId(null)}
              aria-label="Закрыть"
              className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-paper/10 text-paper hover:bg-rec mobile-hide"
            >
              <CloseIcon />
            </button>
            <MobileClose onClick={() => setActiveId(null)} />
            <motion.div
              initial={WIN.initial}
              animate={WIN.animate}
              exit={WIN.exit}
              onClick={(e) => e.stopPropagation()}
              className="win-shell relative w-full max-w-5xl"
            >
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-ink-soft">
                <iframe
                  key={active.id}
                  className="h-full w-full"
                  src={`https://www.youtube.com/embed/${active.youtubeId}?autoplay=1&rel=0`}
                  title={active.title}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-4 text-paper">
                <div>
                  <div className="font-display text-xs uppercase tracking-[0.15em] text-rec">
                    {allCategories(active).map((c) => tr(c)).join(" / ")}
                    {active.sphere && (
                      <span className="text-paper/40"> · {active.sphere}</span>
                    )}
                  </div>
                  <h3 className="mt-2 font-sans text-[1.35rem] font-light uppercase tracking-[0.01em] sm:text-[1.688rem]">
                    {active.title}
                  </h3>
                  {formatDuration(active.duration) && (
                    <p className="mt-1 text-sm text-paper/60">{formatDuration(active.duration)}</p>
                  )}
                </div>
                <div className="font-display text-xs text-paper/40">Esc закрыть</div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
      )}

      {limit && <LeadModal open={leadOpen} onClose={() => setLeadOpen(false)} />}
    </section>
  );
}
