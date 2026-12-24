"use client";

import { useBootPreload } from "@/lib/boot-sequence";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import LeadModal from "@/components/home/LeadModal";
import { fitValue, useRefit } from "@/lib/use-fit-text";
import { discountOf } from "@/lib/promos";
import { cardImage } from "@/lib/card-image";
import { tr } from "@/i18n/tr";

// The one loud, sale-poster-styled card on the page — every other surface
// on /content is quiet glass-on-film, so this is meant to read as a
// deliberate exception (Egor's reference: a bright blue banner with a
// countdown chip and a big bold price).
//
// Two separate actions now, not one card-wide click — Egor's ask: "Подробнее"
// is a real link to the offer's own direction page, while "Заказать" is the
// only thing that opens the lead popup. A single onClick on the whole card
// couldn't tell those apart, so the card itself is a plain div now and each
// pill is its own element.
//
// Made generic (props instead of hardcoded AI-video copy) once a second
// instance was needed on /content's chapter 05 (Process) — same card
// mechanic, a different service, a different photo and a different accent
// so the two don't read as the same banner twice. `palette` picks which:
// "warm" is the original magenta→orange tied to /content's own `.kw`
// keywords; "cyan" is the second offer's own cyan→indigo, kept as its own
// named variant (not a raw colour prop) so any future third offer has an
// obvious third option to add rather than inline styles creeping in here.
export type PromoCardPalette = "warm" | "cyan";

// A plain string renders as before (Process.tsx's dash list). The
// `{ lead, rest }` form is the "thesis" look Egor asked for on the Trust
// card: a bold accent-coloured lead phrase with a check mark, and a short
// white tail — so the benefit is caught at a glance instead of read.
export type PromoDetail = string | { lead: string; rest?: string };

export default function PromoCard({
  glow = false,
  palette = "warm",
  image,
  imageAlign = "center 35%",
  video,
  badge,
  title,
  subtitle,
  details,
  price,
  oldPrice,
  href,
  leadPrefill,
  decor,
  poster = "a",
  short,
}: {
  glow?: boolean;
  palette?: PromoCardPalette;
  image: string;
  /** CSS `object-position` for the background photo — different source
   *  photos crop differently before the tint/gradient settle over them. */
  imageAlign?: string;
  /** When set, an autoplaying muted loop replaces the static photo — same
   *  frame (`image` becomes its `poster`), brighter and less dimmed than
   *  the photo variant since motion already draws the eye without needing
   *  as much tint on top. */
  video?: string;
  badge: string;
  title: string;
  subtitle: string;
  /** Bullet list under the subtitle — what's actually included in the
   *  offer. Optional: the compact Trust.tsx instance skips it, the fuller
   *  Process.tsx one uses it to spell out the deal instead of a one-liner. */
  details?: PromoDetail[];
  price: string;
  /** Только если есть тариф с тем же составом — см. lib/promos.ts. */
  oldPrice?: string;
  href: string;
  leadPrefill: { format: string; wishes: string };
  /** Optional decorative motion layer — sits above the photo/video and its
   *  tint but below the text/price/buttons, so it reads as part of the
   *  background rather than something floating over the copy. */
  decor?: ReactNode;
  /** «Постер» — гибрид вариантов B и C, который Егор утвердил 2026-09-28
   *  для ВСЕХ окошек акций: притушенный кадр работы вместо синей заливки,
   *  крупная скидка в градиенте страницы, одна строка текста вместо списка.
   *  "a" (по умолчанию) — скидка сверху, "b" — всё прижато к низу. Прежняя
   *  синяя карточка со списком осталась только как запасной код. */
  poster?: "a" | "b";
  /** Одна строка «что входит» для постера. */
  short?: string;
}) {
  const bootPreload = useBootPreload();
  const [open, setOpen] = useState(false);
  const cyan = palette === "cyan";
  const videoRef = useRef<HTMLVideoElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLSpanElement>(null);
  const bottomRef = useRef<HTMLSpanElement>(null);

  // Егор: мелкая подпись в растянутой карточке оставляла пустые поля —
  // подпись и список растут (--promo-fit, до ×1.9), пока вместе с ценой и
  // кнопками помещаются в высоту, которую задают соседи по ряду. Карточка
  // от этого не растёт: меряем высоту при исходном кегле и в неё и влезаем.
  useRefit(
    cardRef,
    () => {
      const card = cardRef.current;
      const top = topRef.current;
      const bottom = bottomRef.current;
      if (!card || !top || !bottom) return;
      const set = (v: number) => card.style.setProperty("--promo-fit", String(v));
      set(1);
      const pad = parseFloat(getComputedStyle(card).paddingTop) + parseFloat(getComputedStyle(card).paddingBottom);
      const room = card.clientHeight - pad;
      fitValue(set, () => top.offsetHeight + bottom.offsetHeight + 10 <= room, 1, 1.9);
    },
    `${subtitle}:${details?.length ?? 0}`,
  );

  // The `autoPlay` attribute alone doesn't reliably start playback in every
  // browser/timing scenario (same issue DirectionsGrid's DirectionOrb hit) —
  // calling .play() imperatively once the element exists guarantees it.
  useEffect(() => {
    videoRef.current?.play().catch(() => {});
  }, []);

  if (poster) {
    const off = discountOf(tr(price), oldPrice && tr(oldPrice));
    const discount = off > 0 ? <span className="kw font-display font-bold leading-none tracking-tight">−{off}%</span> : null;
    const prices = (
      <span className="flex flex-col">
        <span className={`font-display leading-none text-white ${discount ? "text-lg" : "text-[1.7rem]"}`}>{price}</span>
        {oldPrice && <span className="mt-1 font-display text-[calc(10*var(--s))] leading-none text-white/50 line-through">{oldPrice}</span>}
      </span>
    );
    const buttons = (
      <span className="flex flex-wrap items-center gap-2">
        <Link href={href} className="btn-neon !px-3.5 !py-1.5 !text-[calc(9*var(--s))]">Подробнее</Link>
        <button type="button" onClick={() => setOpen(true)} className="btn-neon !px-3.5 !py-1.5 !text-[calc(9*var(--s))]" style={{ "--btn-neon-delay": "1.8s" } as CSSProperties}>
          Заказать <span aria-hidden="true">→</span>
        </button>
      </span>
    );
    return (
      <>
        <div className="late-window relative h-full w-full">
          <span className="promo-card-badge-lift absolute -top-3 left-4 z-20 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 font-display text-[calc(8*var(--s))] uppercase tracking-[0.14em] text-white" aria-hidden="true">
            <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white" />
            {badge}
          </span>
          <div className="promo-card promo-card-poster group relative flex h-full w-full flex-col overflow-hidden rounded-2xl p-4 pt-5 text-left">
            <span className="promo-card-border pointer-events-none absolute inset-0 rounded-2xl" aria-hidden="true" />
            {video ? (
              <video ref={videoRef} src={video} poster={image} autoPlay muted loop playsInline preload={bootPreload} style={{ objectPosition: imageAlign }} className="promo-card-image pointer-events-none absolute inset-0 h-full w-full object-cover" />
            ) : (
              <img src={cardImage(image)} alt="" aria-hidden="true" loading="lazy" style={{ objectPosition: imageAlign }} className="promo-card-image pointer-events-none absolute inset-0 h-full w-full object-cover" />
            )}
            <span className="promo-card-tint pointer-events-none absolute inset-0" aria-hidden="true" />
            {poster === "a" ? (
              <span className="relative z-10 flex h-full flex-col">
                <span className="font-display text-sm uppercase leading-tight tracking-tight text-white">{title}</span>
                <span className="mt-3 flex items-center gap-3">
                  {discount && <span className="text-[2.6rem]">{discount}</span>}
                  {prices}
                </span>
                <span className="body-small mt-2 !text-white/80">{short ?? subtitle}</span>
                <span className="mt-auto pt-3">{buttons}</span>
              </span>
            ) : (
              <span className="relative z-10 mt-auto flex flex-col">
                <span className="flex items-end justify-between gap-3">
                  <span className="font-display text-base uppercase leading-[1.05] tracking-tight text-white">{title}</span>
                  {discount && <span className="shrink-0 text-[1.9rem]">{discount}</span>}
                </span>
                <span className="body-small mt-1.5 !text-white/80">{short ?? subtitle}</span>
                <span className="mt-3 flex items-center justify-between gap-3">
                  {prices}
                  {buttons}
                </span>
              </span>
            )}
          </div>
        </div>
        <LeadModal open={open} onClose={() => setOpen(false)} prefill={leadPrefill} />
      </>
    );
  }

  return (
    <>
      {/* Badge lives outside the card's own overflow-hidden surface now —
          Egor's ask: it should sit on top of the card's top edge, half in
          half out, instead of inside the content flow. This wrapper is the
          plain (non-clipping) positioning context for it; the actual
          "poster" surface below keeps its own overflow-hidden so the photo/
          video and border-flow animation still clip to the rounded corners. */}
      <div className="late-window relative h-full w-full">
        <span
          className="promo-card-badge-lift absolute -top-3 left-4 z-20 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 font-display text-[calc(8*var(--s))] uppercase tracking-[0.14em] text-white"
          aria-hidden="true"
        >
          <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white" />
          {badge}
        </span>

        {/* `glow`: the slow breathing box-shadow BlockAssistant's search bar
            has (assistant-bar-glow in globals.css), in this card's own accent
            pair — Trust.tsx's ask once this card sat under the five reasons,
            where it reads as the page's second point of attention next to
            that bar. Off by default so a page that reuses this card without
            that context isn't forced into it. */}
        <div
          ref={cardRef}
          className={`promo-card group relative block h-full w-full overflow-hidden rounded-2xl p-3 text-left ${
            cyan ? "promo-card-cyan" : ""
          } ${glow ? (cyan ? "promo-card-pulse-glow-cyan" : "promo-card-pulse-glow") : ""}`}
        >
          {/* The card's own breathing border — the offer's accent pair
              running around the edge instead of a static ring, so the card
              reads as "on brand" and alive rather than just a blue sale
              banner with a logo-colour accent tacked on top. */}
          <span className="promo-card-border pointer-events-none absolute inset-0 rounded-2xl" aria-hidden="true" />
          {video ? (
            <video
              ref={videoRef}
              src={video}
              poster={image}
              autoPlay
              muted
              loop
              playsInline
              preload={bootPreload}
              style={{ objectPosition: imageAlign }}
              className="promo-card-image promo-card-video pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <img
              src={cardImage(image)}
              alt=""
              aria-hidden="true"
              loading="lazy"
              style={{ objectPosition: imageAlign }}
              className="promo-card-image pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          )}
          <span className="promo-card-tint pointer-events-none absolute inset-0" aria-hidden="true" />
          <span className="promo-card-glow pointer-events-none absolute inset-0" aria-hidden="true" />
          {decor}
          {/* h-full + justify-between: the card stretches to match its
              neighbour (see the grid/flex row it's dropped into), so the
              price and buttons anchor to the bottom instead of floating
              wherever the text above happens to end. */}
          <span className="relative z-10 flex h-full flex-col justify-between">
            <span ref={topRef}>
              {/* "warm" reuses the page's own `.kw` magenta→orange (Trust.tsx
                  sits inside .content-warm-headings, so `.kw` here already
                  picks up /content's own ramp) — "cyan" gets its own gradient
                  class since `.kw` is fixed to the page's warm ramp. */}
              <span
                className={`promo-card-title mt-1 block font-display text-base uppercase leading-[1.09] tracking-tight ${
                  cyan ? "promo-card-title-cyan" : "kw"
                }`}
              >
                {title}
              </span>
              {/* Набрано как описания шагов в соседних окошках (font-display,
                  tracking-tight) — Егор: «как в окошках с последовательностью». */}
              <span className="mt-1 block font-display text-[length:calc(10px*var(--promo-fit,1))] leading-snug tracking-tight text-white">
                {subtitle}
              </span>
              {details && details.length > 0 && (
                <ul className="mt-1.5 space-y-[calc(0.25rem*var(--promo-fit,1))]">
                  {details.map((item) =>
                    typeof item === "string" ? (
                      <li key={item} className="font-display text-[length:calc(9px*var(--promo-fit,1))] leading-snug tracking-tight text-white">
                        {item}
                      </li>
                    ) : (
                      <li key={item.lead} className="flex items-start gap-1.5 text-[length:calc(10px*var(--promo-fit,1))] leading-snug text-white">
                        <span
                          className={`mt-px shrink-0 font-bold ${cyan ? "text-[#5ee7ff]" : "text-[#ffb36b]"}`}
                          aria-hidden="true"
                        >
                          ✓
                        </span>
                        <span>
                          <b className={`font-extrabold uppercase tracking-wide ${cyan ? "text-[#5ee7ff]" : "text-[#ffb36b]"}`}>
                            {item.lead}
                          </b>
                          {item.rest && <span className="font-semibold"> {item.rest}</span>}
                        </span>
                      </li>
                    ),
                  )}
                </ul>
              )}
            </span>
            <span ref={bottomRef}>
              <span className="flex items-baseline gap-2">
                <span className="font-display text-xl leading-none text-white">{price}</span>
                {oldPrice && <span className="font-display text-sm leading-none text-white/50 line-through">{oldPrice}</span>}
              </span>
              <span className="mt-2 flex flex-wrap items-center gap-2">
                <Link href={href} className="btn-neon !px-3.5 !py-1.5 !text-[calc(9*var(--s))]">
                  Подробнее
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="btn-neon !px-3.5 !py-1.5 !text-[calc(9*var(--s))]"
                  style={{ "--btn-neon-delay": "1.8s" } as CSSProperties}
                >
                  Заказать
                  <span aria-hidden="true">→</span>
                </button>
              </span>
            </span>
          </span>
        </div>
      </div>

      <LeadModal open={open} onClose={() => setOpen(false)} prefill={leadPrefill} />
    </>
  );
}
