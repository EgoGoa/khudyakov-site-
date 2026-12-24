"use client";

import { Link } from "@/i18n/navigation";
import Appear from "@/components/ui/Appear";
import { BEAT, DUR, STAGGER } from "@/lib/motion";
import { useStageActive, useStageStarted } from "@/components/ui/CinematicStage";
import { contentDirections, type ContentDirection } from "@/lib/service-content";
import { works } from "@/lib/data";
import type { Work } from "@/lib/types";
import TeamAskCard from "@/components/home/TeamAskCard";
import ReelsDeck from "@/components/home/content/ReelsDeck";
import { TEAM } from "@/lib/team";
import { cardImage } from "@/lib/card-image";

// Picks one work per direction, greedily excluding whatever an earlier
// direction already claimed. Several works[] categories share pieces via
// `tags` (e.g. a "Рекламные" work also tagged "Имиджевые и презентации"),
// so matching each direction independently used to hand two different cards
// the exact same clip — this walks the directions in order and skips
// anything already used.
function pickWorks(directions: ContentDirection[]): (Work | undefined)[] {
  const used = new Set<string>();
  return directions.map((direction) => {
    const category = direction.worksCategory;
    if (!category) return undefined;
    const match = works.find(
      (w) =>
        w.youtubeId &&
        !used.has(w.youtubeId) &&
        (w.category === category || w.tags?.includes(category))
    );
    if (match?.youtubeId) used.add(match.youtubeId);
    return match;
  });
}

// The circle: a short local clip, self-hosted (was a live YouTube embed —
// one less third-party origin, and no per-card iframe decoding off-stage).
// Same on-stage gate as before: this chapter lives inside CinematicStage,
// the scroll-jank-sensitive pinned deck, so the <video> only autoplays once
// the visitor has actually scrolled to this chapter (same gate SlideVideo
// uses on ServicePicker for its one background video); at rest it shows the
// poster frame instead of decoding anything.

// A fixed-size circle in the top-right corner, not a full-height media
// panel: stretching the circle to the card's own height made its width grow
// right along with it (width = height on a circle), which left the text
// column too narrow for the description to survive at any card height that
// still fit the chapter's one-screen budget. Fixed size decouples the two —
// the card can now grow to fit three lines of copy without the circle
// growing with it.
// The whole card is the link to `/content/[slug]` now — Egor's ask: hover
// anywhere on a direction card and it should glow and lift, click anywhere
// on it (except "Заполнить бриф", its own separate offer) and it opens that
// direction's page. A <Link> can't wrap "Заполнить бриф" (its own <Link>)
// without nesting one <a> inside another, so this uses the standard
// link-behind-content card: a full-cover Link at the back (z-0) catches
// every click, the visible content sits above it with pointer-events
// disabled so clicks fall through to that Link, and "Заполнить бриф" opts
// back into pointer-events on its own to stay independently clickable. Cyan
// glow (`--card-glow-rgb`, see .deck-card-glow in globals.css) matches the
// hover colour "Подробнее ↗" already used on this exact link before this
// change folded it into the whole card.
const DIRECTION_BG: Record<string, string> = {
  presentation: "/images/stock/businesswoman-office.webp",
  advertising: "/images/stock/smm-collage-megaphone.webp",
  image: "/images/stock/uv-paint-face.webp",
  "ai-video": "/images/stock/ai-wireframe-face.webp",
  graphics: "/images/stock/arch-3d-hand.webp",
};

function DirectionCard({ direction }: { direction: ContentDirection; work?: Work; active: boolean }) {
  return (
    <div
      className="deck-card-glow relative flex h-full min-h-0 max-sm:gap-4 sm:min-h-[calc(190*var(--s))] flex-col justify-between rounded-2xl border border-transparent bg-ink/45 p-4 backdrop-blur-md sm:p-5"
      style={{ "--card-glow-rgb": "0, 210, 255" } as React.CSSProperties}
    >
      {/* Фон окошка — стоковый кадр по смыслу направления вместо круглого
          видео-превью (Егор): кадр виден, но плотное затемнение не даёт ему
          перебить текст. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-2xl">
        <img src={cardImage(DIRECTION_BG[direction.slug] ?? "/images/stock/night-lights.webp")} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <span className="absolute inset-0 bg-[linear-gradient(100deg,rgba(11,11,16,0.9)_0%,rgba(11,11,16,0.7)_55%,rgba(11,11,16,0.45)_100%)]" />
      </span>
      <Link
        href={`/content/${direction.slug}`}
        aria-label={`Подробнее: ${direction.title}`}
        className="absolute inset-0 z-0 rounded-2xl"
      />

      <div className="pointer-events-none relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="direction-card-title font-display text-base uppercase leading-tight tracking-tight text-white [text-shadow:0_2px_16px_rgba(11,11,16,0.9)] transition-[color] sm:text-lg">
            {direction.title}
          </h3>
          {/* Тот же стиль, что у «Формата не из списка» рядом (Егор
              отметил его как образец): фирменный дисплейный шрифт крупнее
              обычного тела, а не мелкий текст на общих основаниях —
              читается сразу, а не угадывается. */}
          {/* +30% к body-small (Егор, 2026-10-12): 8.5→11px, 10→13px. */}
          <p className="body-small mt-1.5 line-clamp-4 !text-[calc(11*var(--s))] sm:line-clamp-3 sm:!text-[calc(13*var(--s))]">
            {direction.cardLine ?? direction.description}
          </p>
        </div>

      </div>

      <div className="pointer-events-none relative z-10 mt-2 flex items-center gap-3">
        <span className="btn-neon pointer-events-none !px-3.5 !py-1.5 !text-[calc(10*var(--s))]">
          Узнать больше
        </span>
        <Link
          href={`/content/${direction.slug}`}
          aria-label={`Подробнее: ${direction.title}`}
          className="btn-neon pointer-events-auto grid h-8 w-8 shrink-0 !p-0 place-items-center text-paper/85 transition-colors duration-300 hover:text-orange"
          style={{ "--btn-neon-delay": "1.8s" } as React.CSSProperties}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 17 17 7M9 7h8v8" />
          </svg>
        </Link>
      </div>
    </div>
  );
}

// Sixth tile, between the five direction cards and the consult card —
// Egor's ask after seeing the grid live: five cards plus the tall consult
// card left an empty gap under "AI-видео" and "Графика" (that row's height
// follows the consult card, and the two plain cards next to it stop early).
// Rather than paper over the gap with spacing, it gets real content: a
// pitch for formats that don't have their own direction card at all —
// podcast, documentary, music video — the point being the range is wider
// than the five tiles above suggest, not just these five. Styled like
// DirectionCard (same glass tile, same "Узнать больше" pill) so it reads as
// a sixth format rather than a decoration, but it links to /brief instead
// of a /content/[slug] page — there is no dedicated landing page for "an
// unlisted custom format" to send anyone to.
function SpecialFormatCard() {
  return (
    // Outer wrapper stays un-clipped so the badge below can sit lifted half
    // over the card's own top edge (PromoCard's own trick — see that
    // component) instead of being cut off by the inner card's
    // overflow-hidden, which it needs for the gradient border ring.
    <div className="relative h-full">
      {/* Brought back after Egor's correction: not the plain small-caps
          label this briefly became, but the same lifted, pulsing
          magenta→orange pill PromoCard's own badge uses (.promo-card-badge-
          lift in globals.css) — this page's own warm gradient, breathing
          instead of static, bolder than a caption. */}
      <span
        className="promo-card-badge-lift format-badge-soft-blink absolute -top-3 left-4 z-20 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 font-display text-[calc(9*var(--s))] font-bold uppercase tracking-[0.14em] text-white"
        aria-hidden="true"
      >
        <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white" />
        Формат не из списка?
      </span>

      <div
        className="deck-card-glow relative flex h-full min-h-0 max-sm:gap-4 sm:min-h-[calc(190*var(--s))] flex-col justify-between overflow-hidden rounded-2xl border border-transparent bg-ink/45 p-4 backdrop-blur-md sm:p-5"
        style={{ "--card-glow-rgb": "0, 210, 255" } as React.CSSProperties}
      >
        <Link href="/brief/content" aria-label="Обсудить свой формат" className="absolute inset-0 z-0 rounded-2xl" />

        <div className="pointer-events-none relative z-10 mt-2">
          <h3 className="direction-card-title font-display text-base uppercase leading-tight tracking-tight text-white [text-shadow:0_2px_16px_rgba(11,11,16,0.9)] transition-[color] sm:text-lg">
            Подкаст, документалка, клип и другое…
          </h3>
          {/* Egor's follow-up: too big, and plain sans read flat next to the
              badge/heading's own character. Set in the site's display face
              (Bebas — same family the headings use, just mixed case here
              instead of shouting caps) rather than loading a new font for
              one line — reads distinctive without introducing a font
              nobody else on the page uses. */}
          <p className="mt-1.5 line-clamp-3 font-display text-xs leading-snug tracking-tight text-paper/65 [text-shadow:0_2px_16px_rgba(11,11,16,0.9)] sm:text-sm">
            Это не весь диапазон. Подберём формат под цель на бесплатной онлайн-сессии.
          </p>
        </div>

        <div className="pointer-events-none relative z-10 mt-2 flex items-center gap-3">
          <span className="btn-neon pointer-events-none !px-3.5 !py-1.5 !text-[calc(10*var(--s))]">Обсудить формат</span>
          <Link
            href="/brief/content"
            aria-label="Обсудить свой формат"
            className="btn-neon pointer-events-auto grid h-8 w-8 shrink-0 !p-0 place-items-center text-paper/85 transition-colors duration-300 hover:text-orange"
            style={{ "--btn-neon-delay": "1.8s" } as React.CSSProperties}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M7 17 17 7M9 7h8v8" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}

// A real person instead of a Telegram badge — Egor's ask once every other
// "есть вопрос" card on the site got a face: this is the same slot and the
// same job (help picking a format), now answered by name. Egor himself
// rather than a specialist — "не знаете формат" is exactly the
// admin/producer question he described handling on every page.
//
// Full (non-compact) card, with its own background photo — Egor's original
// design, reinstated after a compact-bar version briefly stood here to buy
// back some of the row's height; he asked for the original look back
// instead. What actually keeps this row from overflowing is the grid's own
// explicit placement below (this card spans two row tracks in column 3),
// not the card's own size.
function ConsultCard() {
  return (
    <TeamAskCard
      member={TEAM.egor}
      question="Подскажу, какой формат нужен!"
      pitch="Помогу понять задачу и проработать концепцию — в формате видеосессии или аудиоконференции."
      actionLabel="Пообщаемся"
      className="h-full"
      backgroundImage="/images/blocks/stock-brainstorm.jpg"
      classic
      row
      hook={{ percent: 97 }}
    />
  );
}

export default function DirectionsGrid() {
  // useStageActive(0) alone is true from the very first render — chapter 0
  // is "active" by the deck's default state before the visitor has
  // scrolled anywhere near it (Hero/ServicePicker sit above it) — which
  // was mounting all six cards' autoplaying YouTube embeds immediately on
  // page load. useStageStarted() only flips once the deck has actually
  // scrolled into view.
  // Both hooks are called unconditionally and combined afterwards. Written as
  // `useStageActive(0) && useStageStarted()` this broke the Rules of Hooks:
  // `&&` short-circuits, so on every render where the first returned false the
  // second was never called at all. React identifies hooks purely by call
  // order, so a render that calls one hook followed by a render that calls two
  // makes it hand the second hook's slot to the wrong state — the class of bug
  // that surfaces later as inexplicable stale values or a crash, not as an
  // error at the call site.
  const stageActive = useStageActive(0);
  const stageStarted = useStageStarted();
  const active = stageActive && stageStarted;
  const picks = pickWorks(contentDirections);

  // The six cards cascade one after another rather than arriving as a single
  // slab — the same STAGGER the lists on every other service page read on.
  // The consult card is deliberately last in that cascade as well as last in
  // the grid: it is the ask, and it should land after the five formats it
  // offers to help choose between.
  const cards = [
    ...contentDirections.map((direction, i) => (
      <DirectionCard key={direction.slug} direction={direction} work={picks[i]} active={active} />
    )),
    <SpecialFormatCard key="special" />,
    <ConsultCard key="consult" />,
    // Карусель рилсов на месте высокого окошка Егора (правая колонка, две
    // строки); сам Егор встал рядом с «Подкастом» обычной плиткой.
    <ReelsDeck key="reels" running={active} />,
  ];

  // Окошки появляются по очереди в порядке чтения сетки (ряд за рядом,
  // слева направо), включая окошко Егора и карусель рилсов; пауза только
  // между заголовком и первым окошком (Егор, 2026-10-03). Раньше порядок
  // шёл по массиву, и Егор с каруселью приходили последними, через 6 секунд.
  const keys = cards.map((c) => String(c.key));
  const rest = keys.filter((k) => !["image", "special", "consult", "reels"].includes(k));
  const order = [rest[0], rest[1], "consult", rest[2], rest[3], "reels", "image", "special"];
  const rankOf = (k: string) => {
    const r = order.indexOf(k);
    return r < 0 ? order.length : r;
  };

  return (
    <div className="grid gap-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-[1fr_1fr_1.5fr]">
      {cards.map((card, i) => (
        // `as="article"` so each card stays a direct child of the CSS grid:
        // a plain wrapping <div> would still be the grid cell, but article
        // is what the card actually is, and it matches how /smm's own
        // cascading card grids are built.
        //
        // Explicit placement on the last two cards, not auto-flow: the
        // consult card is pinned to column 3 and spans both of the grid's
        // two rows (`lg:row-span-2`), which is what makes it read taller
        // than its neighbours in the first place. The five direction cards
        // above still auto-flow into row 1 (3 cards) and row 2 columns 1–2
        // (AI-видео, Графика) — CSS grid skips column 3 there because the
        // consult card already claims it. That leaves exactly one empty
        // cell, row 3 columns 1–2, which the special-format card fills by
        // spanning both (`lg:col-span-2`) instead of sitting alone.
        <Appear
          key={card.key}
          as="article"
          from="up"
          delay={BEAT.content + rankOf(keys[i]) * STAGGER.tight}
          duration={DUR.row}
          className={
            card.key === "reels"
              ? "h-full sm:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-start-2 lg:row-span-2"
              : card.key === "consult"
                ? "h-full lg:col-start-3 lg:row-start-1"
                : card.key === "image"
                  ? "self-start lg:col-start-1 lg:row-start-3"
                  : card.key === "special"
                    ? "self-start lg:col-start-2 lg:row-start-3"
                    : "self-start"
          }
        >
          {card}
        </Appear>
      ))}
    </div>
  );
}
