"use client";

import { useEffect, useRef, useState } from "react";
import { playUi } from "@/lib/sound";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { ReactNode } from "react";
import { CloseIcon } from "@/components/ui/Icons";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import { WIN, WIN_DIM } from "@/lib/motion";
import MobileClose from "@/components/ui/MobileClose";

const EASE = [0.22, 1, 0.36, 1] as const;

// How long the whole subtree is kept alive after `open` goes false — the
// slower of the two exits below (0.4s) plus a beat. See the mount gate in
// the component itself for why this is ours to do rather than
// AnimatePresence's.
const EXIT_MS = 500;

// A bounded card centred on screen, with the page behind it dimmed but not
// blurred — the blur lives on the card itself (its own backdrop-filter), so
// only what's directly behind the window reads as frosted glass. The rest of
// the site stays sharp, just darkened. No border/ring on the card by design
// — light, translucent fill plus a strong blur is what sells "glass" here,
// not an edge. Shared by WelcomeOverlay (the first-visit greeting),
// ServiceMenuOverlay (the per-service "с чего начнём?" menu), and VibeRail
// (the "Vibe" row and each block's own Vibe-mode window), so the same look
// opens from any entry point instead of several drifting dialogs.
export default function CenterModal({
  open,
  onClose,
  ariaLabel,
  children,
  // The welcome/service overlays' content (voice wave, 4-5 menu buttons)
  // wants the wider 2xl card this defaults to. LeadModal's brief — a
  // vertical stack of question rows — read as "taking over the page" at
  // that width on a normal laptop, so it opts into a narrower card with
  // tighter padding instead of every CenterModal getting smaller.
  compact = false,
  // Вайб-окно (приветствие и выбор направления) — Егор попросил его
  // «меньше и прозрачнее»: там внутри только несколько кнопок, и плотная
  // подложка на такой площади читается как заслонка перед сайтом, а не как
  // стекло над ним. Заливка становится легче, а блюр — сильнее: если просто
  // убавить непрозрачность, текст поедет по контрастному видео под ним;
  // блюр гасит этот рисунок и держит кнопки читаемыми при более прозрачной
  // подложке. Остальные окна (бриф, вайб-режим блока) не трогаются.
  translucent = false,
  // Вступительная сцена: рамки у окна нет совсем — ни стекла, ни тени, ни
  // ширины. Остаётся только затемнение страницы и крестик, а всё остальное
  // рисует содержимое. Так задумана новая сцена входа: логотип и заголовок
  // стоят на прозрачном, а стеклом там работают сами карточки. Прежний
  // `translucent` для этого не годился — он всё ещё карточка, просто более
  // прозрачная, и её кромка оказывалась второй рамкой вокруг карточек.
  bare = false,
}: {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  children: ReactNode;
  compact?: boolean;
  translucent?: boolean;
  bare?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Звук окна (lib/sound). Вступительная сцена (`bare`) — это карточки,
  // которые появляются одна за другой, поэтому у неё «тюк-тюк-тюк», у
  // обычных окон — мягкое двухнотное «открылось». Первый рендер молчит.
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    playUi(open ? (bare ? "windows" : "open") : "close");
  }, [open, bare]);

  // Unmounting is ours, not AnimatePresence's.
  //
  // framer-motion 12 does not reliably drop this dialog's exiting child:
  // the fade itself plays to the end, but the node is never removed from
  // the tree. What is left behind is this `fixed inset-0 z-[100]` layer at
  // opacity 0 — invisible, and still covering the entire viewport with
  // `pointer-events: auto`. Every click on the page then lands on the
  // backdrop instead of the page (which also fires `onClose` again), and
  // `aria-modal="true"` keeps the whole document hidden from assistive
  // tech. Reproduced in a production build as well as in dev, so it is not
  // a StrictMode artefact, and an explicit `key` on the child did not help.
  //
  // `keepAlive` therefore holds the subtree for exactly as long as the exit
  // needs to play, and then this component returns null — which takes the
  // stuck node with it. Children unmount properly too, so the widgets
  // inside stop their own timers on close.
  const [keepAlive, setKeepAlive] = useState(false);
  useEffect(() => {
    if (open) {
      // Arming the grace period the moment the dialog opens. The rule below
      // is about effects that sync React state with an external system;
      // this is the dialog's own lifecycle, and there is nothing external
      // to read it from.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setKeepAlive(true);
      return;
    }
    const id = window.setTimeout(() => setKeepAlive(false), EXIT_MS);
    return () => window.clearTimeout(id);
  }, [open]);

  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time mount flag, see the comment at its use below
  useEffect(() => setMounted(true), []);

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(open && mounted, dialogRef);

  if (!open && !keepAlive) return null;

  // `position: fixed` is positioned relative to the nearest ancestor with a
  // `transform` (or filter/perspective/will-change), not the viewport, per
  // spec — and any caller mounted inside an `Appear` (this whole site's
  // entrance-animation wrapper, which leaves a non-identity `transform` on
  // its own motion.div even once settled) turns that ancestor into exactly
  // such a containing block. That trapped this dialog inside whatever small
  // card happened to open it (PromoCard, BlockAssistant's bar) instead of
  // covering the screen. A portal to `document.body` sidesteps the whole
  // class of bug: this dialog is never a descendant of the caller's own DOM
  // position, so no ancestor the caller doesn't control can affect it.
  //
  // The portal needs `document`, which doesn't exist during SSR — but
  // branching on `typeof document` directly is exactly the server/client
  // branch React's hydration warning calls out: SSR always saw `undefined`
  // and returned null, while the client's very first render already has a
  // `document` and returns the portal, so React throws away the whole page
  // and rebuilds it from scratch on every load (the visible flash/jump on
  // /content Egor flagged). Gating on a `mounted` flag that starts false
  // keeps the first client render identical to the server's, and only flips
  // to the portal a tick later in a normal effect-driven re-render.
  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={WIN_DIM.initial}
          animate={bare ? { opacity: 1 } : WIN_DIM.animate}
          exit={bare ? { opacity: 0 } : WIN_DIM.exit}
          // bare (вступительная сцена) — 0.32 читалось как резкий хлопок
          // тёмной подложки прямо на месте, где только что стоял знак
          // (просьба Егора после проверки живьём). Остальные окна (bare
          // false) не трогаю — у них своя, уже принятая скорость.
          transition={{ duration: bare ? 0.55 : 0.35, ease: EASE }}
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          className={`fixed inset-0 z-[100] flex outline-none justify-center overflow-y-auto px-4 ${bare ? "pt-2 pb-10 sm:pt-3" : "cm-pad py-10"} sm:px-6 ${
            // Сцена входа гасит И размывает страницу под собой (см.
            // .welcome-backdrop в globals.css). Остальные окна только
            // затемняют: у них блюр живёт на собственном стекле карточки,
            // а здесь карточки стоят прямо на странице.
            //
            // items-start вместо items-center только у вступительной сцены
            // (bare) — Егор попросил поднять лого выше; остальные окна
            // (бриф, вайб-режим блока) остаются вертикально по центру.
            bare ? "items-start" : "items-center"
          }`}
          onClick={onClose}
        >
          {/* Сайт за окном темнеет и уходит в расфокус — как за кабинетом
              (CabinetWindow). Затемнение и блюр — отдельным слоем рядом с
              окном, а не на контейнере: backdrop-filter предка ломает блюр
              стекла самого окна. */}
          <div className="site-scrim" aria-hidden="true" />
          <motion.div
            // Вступительная сцена (bare) на входе не анимируется как единый
            // блок — заголовок, карточки и логотип внутри уже растворяются
            // каждый сам по себе (WelcomeWidget), и если бы контейнер тоже
            // проявлялся через тот же блюр/opacity, два затухания
            // перемножались бы и картинка читалась мутно и как будто с
            // задержкой — та самая жалоба «нет плавности». Поэтому вход у
            // bare-контейнера мгновенный (initial === animate), а вот уход
            // остаётся общим растворением, тем же приёмом, что и у
            // логотипа в заставке перед ней (IntroSplash): сцена не влетает
            // сюда, но уходит туда же, в туман. Обычные окна (бриф,
            // вайб-режим блока) — на прежней механике сдвиг+масштаб, они не
            // связаны с заставкой.
            // Обычные окна — общая анимация окон сайта (WIN, lib/motion).
            initial={bare ? { opacity: 1, y: 0, filter: "blur(0px)" } : WIN.initial}
            animate={bare ? { opacity: 1, y: 0, filter: "blur(0px)" } : WIN.animate}
            exit={bare ? { opacity: 0, y: -8, filter: "blur(14px)" } : WIN.exit}
            transition={{ duration: bare ? 0.4 : 0.4, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
            // Sized wide enough that the voice-wave graphic, the four service
            // buttons and the mic all sit comfortably — the previous unbounded
            // layout floated in the void, so nothing pinned the composition to
            // any deliberate width. Height stays intrinsic to the content but
            // caps at 85vh with its own scroll, for short viewports.
            //
            // Lighter and no border, by design: a translucent grey (not the
            // near-black of the old liquid-glass fill) over a strong blur —
            // the card reads as frosted glass the page shows through, not a
            // bordered panel dropped on top of it. Kept as inline style
            // rather than the .liquid-glass class specifically because that
            // class's own ::before is what painted the hairline gradient
            // border this is deliberately going without.
            style={bare ? undefined : {
              background: translucent ? "rgba(30,32,42,0.34)" : "rgba(38,40,50,0.55)",
              backdropFilter: translucent ? "blur(52px) saturate(150%)" : "blur(40px) saturate(160%)",
              WebkitBackdropFilter: translucent ? "blur(52px) saturate(150%)" : "blur(40px) saturate(160%)",
              // The same pink→cyan family as the "VIBE САЙТ" pill's own
              // glow (see GLASS_BTN.vibe in WelcomeOverlay.tsx), just
              // softer and wider so the whole window reads as lit from
              // that button rather than carrying an unrelated glow of
              // its own.
              boxShadow: translucent
                ? "0 0 50px rgba(236,72,153,0.16), 0 0 80px rgba(56,189,248,0.14)"
                : "0 0 70px rgba(236,72,153,0.22), 0 0 100px rgba(56,189,248,0.19)",
            }}
            className={bare ? "relative w-full max-w-3xl px-2 pt-1 pb-4 sm:px-4" : `win-shell relative w-full rounded-[2rem] ${
              // Вайб-окно не прокручивается ни при каком размере экрана —
              // прямое требование Егора. Оно для этого и худеет само (см.
              // .vibe-window в globals.css): на низких экранах сжимаются волна
              // и отступы, а не появляется полоса прокрутки. Остальные окна
              // (бриф, вайб-режим блока) как были со скроллом, так и остаются:
              // там внутри длинная форма, которую ужать нечем.
              translucent ? "max-h-[94vh] overflow-hidden" : "cm-scroll max-h-[85vh] overflow-y-auto"
            } ${
              translucent
                ? "max-w-md px-5 py-6 sm:px-8 sm:py-8"
                : compact
                  // Сверху своя полоса под крестик: заголовок слева попадал под него.
                  ? "max-w-lg px-5 py-8 sm:px-8 sm:pb-10 sm:pt-[4.25rem]"
                  : "max-w-2xl px-6 py-10 sm:px-12 sm:py-14"
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className={`${bare ? "fixed" : "absolute"} mobile-hide left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-paper/10 text-paper/70 backdrop-blur-md transition hover:bg-paper/20 hover:text-paper sm:left-5 sm:top-5`}
            >
              <CloseIcon />
            </button>
            {children}
          </motion.div>
          <MobileClose onClick={onClose} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
