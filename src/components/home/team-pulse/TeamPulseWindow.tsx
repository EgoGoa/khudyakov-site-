"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import OrderMenu from "./OrderMenu";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { WIN, WIN_DIM, WIN_SETTLE_MS } from "@/lib/motion";
import { CloseIcon } from "@/components/ui/Icons";
import { accentVars, type TeamPulseChatVisual, type TeamPulseData } from "./types";
import TeamPulseScenes, { SCENE_MS, TeamPulseChatScene } from "./TeamPulseScenes";
import SceneArrows from "@/components/ui/SceneArrows";
import TeamPulseChat, { type Phase } from "./TeamPulseChat";
import { marks } from "./marks";
import { useBodyScrollLock } from "@/lib/use-body-scroll-lock";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import { useLeadOpen } from "@/lib/use-lead-open";
import MobileClose from "@/components/ui/MobileClose";

// Большое окно человека команды — нарочно собрано из тех же деталей, что
// окошки услуг (ToolSpotlight): стекло `.glass-panel`, неоновый контур
// `.deck-neon-pulse`, язычок `.spotlight-tab` над окном, кадр под стеклом,
// строка больших цифр снизу. Егор просил, чтобы окна не читались как
// принесённые с другой страницы: человек открывается как ещё одна «услуга».
//
// Графика слева, текст справа — вариант Б, который Егор выбрал по
// скриншотам. «Начать чат» меняет только правую половину: графика
// остаётся, чтобы было видно, о чём разговор.
const EASE = [0.32, 0.72, 0, 1] as const;

export default function TeamPulseWindow({
  data,
  open,
  onClose,
}: {
  data: TeamPulseData;
  open: boolean;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(0);
  const [chat, setChat] = useState(false);
  const [hold, setHold] = useState(false);
  // В чате слева — сцена текущего вопроса Саши с вариантами ответа (свой
  // набор, не сцены рассказа).
  type ChatView = { visual?: TeamPulseChatVisual; chosen?: number; phase: Phase; answers: string[] };
  const firstView = (): ChatView => ({ visual: data.chat[0].visual, phase: "brief", answers: [] });
  const [view, setView] = useState<ChatView>(firstView);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- портал можно строить только после гидратации
  useEffect(() => setMounted(true), []);

  // Кадр окна декодируется заранее, пока карточка просто лежит на странице, —
  // иначе его первая отрисовка попадает прямо в кадры открытия и даёт рывок.
  useEffect(() => {
    const im = new window.Image();
    im.src = data.image;
    im.decode?.().catch(() => {});
  }, [data.image]);

  // Тяжёлая графика окна встаёт только когда само окно раскрылось: на открытии
  // видеокарта занята одним — движением окна (Егор: открытие без рывков).
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- сброс при закрытии
      setSettled(false);
      return;
    }
    const t = setTimeout(() => setSettled(true), WIN_SETTLE_MS + 80);
    return () => clearTimeout(t);
  }, [open]);

  const [orderOpen, setOrderOpen] = useState(false);
  // «Заказать» внизу окна: по клику на её месте встают три способа связи.
  const [picking, setPicking] = useState(false);
  const [orderStart, setOrderStart] = useState<"call" | "session">("call");
  const startOrder = (v: "call" | "session") => {
    setOrderStart(v);
    setOrderOpen(true);
  };
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- меню выбора закрыто при каждом открытии окна
    setOrderOpen(false);
    setPicking(false);
  }, [open]);

  useEffect(() => {
    if (!open || !settled || chat || hold || reduced) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % data.theses.length), SCENE_MS[data.theses[step].scene]);
    return () => clearTimeout(t);
  }, [open, settled, chat, hold, reduced, step, data.theses]);

  // Общая блокировка прокрутки: страница не дёргается вбок, а CinematicStage
  // видит её и не листает главы под окном.
  useBodyScrollLock(open);
  // Само окно — рассказ о человеке; связь — это форма заказа или чат в нём.
  useLeadOpen(open && orderOpen && !chat, "team_order");
  useLeadOpen(open && chat, "team_chat");
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(open && mounted, dialogRef);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Закрыли — в следующий раз окно снова открывается рассказом, а не
  // посреди брошенного чата.
  useEffect(() => {
    if (open) return;
    const t = setTimeout(() => {
      setChat(false);
      setStep(0);
      setView({ visual: data.chat[0].visual, phase: "brief", answers: [] });
    }, 400);
    return () => clearTimeout(t);
  }, [open, data.chat]);

  if (!mounted) return null;

  const t = data.theses[step];
  const go = (d: number) => setStep((s) => (s + d + data.theses.length) % data.theses.length);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="team-pulse-window"
          className="team-win-wrap fixed inset-0 z-[80] flex items-end justify-center px-3 pb-3 pt-[4.5rem] sm:items-center sm:px-10 sm:pb-6 sm:pt-24"
          initial={WIN_DIM.initial}
          animate={WIN_DIM.animate}
          exit={WIN_DIM.exit}
        >
          {/* Сайт за окном темнеет и уходит в расфокус — тот же слой, что у
              вайб-окна и стартового меню (Егор, 2026-10-12). */}
          <div className="site-scrim" onClick={onClose} aria-hidden="true" />
          <MobileClose onClick={onClose} />

          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={`${data.member.name}: ${data.windowCta}`}
            className="win-shell relative outline-none h-[min(640px,calc(100dvh-6.5rem))] w-full max-w-[calc(1200*var(--s))] sm:h-[min(580px,calc(100dvh-9rem))]"
            style={{ ...accentVars(data.accent), willChange: "transform, opacity" }}
            // Общая анимация окон сайта (WIN, lib/motion).
            initial={reduced ? false : WIN.initial}
            animate={WIN.animate}
            exit={reduced ? { opacity: 0 } : WIN.exit}
            onMouseEnter={() => setHold(true)}
            onMouseLeave={() => setHold(false)}
          >
            <div className="spotlight-tab-wrap">
              <button type="button" className="spotlight-tab spotlight-tab--mini" onClick={() => setChat((c) => !c)}>
                <span className="font-display text-[calc(8*var(--s))] uppercase tracking-[0.1em] sm:text-[calc(9*var(--s))]">
                  {chat ? "Назад к рассказу" : data.windowCta}
                </span>
                <span className="text-[calc(10*var(--s))] leading-none opacity-80">{chat ? "←" : "→"}</span>
              </button>
            </div>

            {/* Крестик — только знак, без рамки и подложки, за краем окна
                (Егор, 2026-10-03): не забирает ни места, ни внимания. */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="absolute -top-11 right-0 z-40 grid mobile-hide h-11 w-11 place-items-center text-white/80 transition hover:text-white sm:-right-11 sm:top-0"
            >
              <CloseIcon />
            </button>

            {/* Свечение живёт отдельным слоем под стеклом: у панели
                overflow-hidden, и собственную тень она бы обрезала. Пульс —
                это прозрачность слоя, а не анимация box-shadow: так дыхание
                идёт на композиторе и не перерисовывает видео под окном. */}
            <span aria-hidden="true" className="team-pulse-halo pointer-events-none absolute inset-0 rounded-[calc(28*var(--s))] sm:rounded-[calc(32*var(--s))]" />
            <div className="glass-panel deck-neon-pulse !absolute inset-0 overflow-hidden rounded-[calc(28*var(--s))] sm:rounded-[calc(32*var(--s))]">
              <span aria-hidden="true" className="pointer-events-none absolute inset-0">
                <img src={data.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 [filter:grayscale(0.2)_contrast(1.05)]" />
                <span className="absolute inset-0 bg-[linear-gradient(270deg,rgba(10,12,16,0.92)_0%,rgba(10,12,16,0.7)_55%,rgba(10,12,16,0.5)_100%)]" />
              </span>

              <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center p-4">
                <div className="pointer-events-auto relative w-full max-w-sm empty:hidden">
                  <OrderMenu
                    open={orderOpen && !chat}
                    onClose={() => setOrderOpen(false)}
                    data={data}
                    showStory={false}
                    startView={orderStart}
                    className="relative"
                  />
                </div>
              </div>

              <div className="relative flex h-full flex-col p-4 sm:p-6 lg:p-8">
                <div className="flex min-h-0 flex-1 flex-col gap-4 sm:flex-row sm:gap-6 lg:gap-8">
                  <div
                    className={`relative shrink-0 overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/10 ${
                      chat ? "hidden sm:block sm:w-[40%]" : "h-[36%] sm:h-auto sm:w-[44%]"
                    }`}
                  >
                    <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_45%,rgba(var(--tp-from-rgb),0.22),transparent_70%)]" />
                    {chat ? (
                      <TeamPulseChatScene visual={view.visual} chosen={view.chosen} phase={view.phase} answers={view.answers} who={data.member.nameGenitive} />
                    ) : (
                      <>
                        {/* Сцена — сразу с окном (Егор, 2026-10-12: окно открывается
                            уже с содержимым); settled держит только автосмену. */}
                        <TeamPulseScenes scene={t.scene} />
                        <SceneArrows onPrev={() => go(-1)} onNext={() => go(1)} />
                      </>
                    )}
                  </div>

                  <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                    {chat ? (
                      <TeamPulseChat data={data} onProgress={setView} />
                    ) : (
                      <>
                        <div className="flex items-center gap-3 pr-12">
                          <span className="team-pulse-photo relative block h-11 w-11 shrink-0 overflow-hidden rounded-full sm:h-12 sm:w-12">
                            <Image unoptimized src={data.member.photo} alt={data.member.name} fill sizes="48px" className="object-cover" />
                          </span>
                          <span>
                            <span className="block font-display text-[calc(14*var(--s))] uppercase tracking-tight text-white">{data.member.name}</span>
                            <span className="mt-0.5 flex items-center gap-1.5 font-display text-[calc(10*var(--s))] uppercase tracking-[0.12em] text-white">
                              <span className="team-pulse-dot" /> {data.member.role} · <span className="team-pulse-warm">на связи</span>
                            </span>
                          </span>
                        </div>

                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={step}
                            className="flex min-h-0 flex-1 flex-col overflow-hidden"
                            initial={reduced ? false : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6, transition: { duration: 0.18 } }}
                            transition={{ duration: 0.4, ease: EASE }}
                          >
                            <h3 className="mt-4 font-display text-[1.3rem] uppercase leading-[1.17] tracking-tight text-white sm:mt-6 sm:text-[1.75rem] lg:text-[2.2rem]">
                              {marks(t.title)}
                            </h3>
                            <p className="mt-2 font-display text-[calc(12*var(--s))] uppercase tracking-[0.04em] text-white sm:text-[calc(14*var(--s))]">{marks(t.sub)}</p>
                            <p className="mt-3 max-w-[40em] font-display text-[calc(12*var(--s))] uppercase leading-snug tracking-tight text-white sm:mt-4 sm:text-[calc(14*var(--s))] lg:text-[calc(15*var(--s))]">
                              {t.desc}
                            </p>
                            <div className="mt-auto pt-3">
                              <div className="flex items-center gap-3">
                                <span className="rounded-[calc(14*var(--s))] border border-white/35 px-3 py-1.5 font-display text-[calc(10*var(--s))] uppercase tracking-[0.14em] text-white">
                                  {t.chip}
                                </span>
                                <span className="font-display text-[calc(16*var(--s))] uppercase sm:text-[calc(20*var(--s))]">{marks(t.chipWord)}</span>
                              </div>
                              <p className="mt-2 hidden font-display text-[calc(12*var(--s))] uppercase leading-snug tracking-tight text-white sm:block sm:text-[calc(13*var(--s))]">
                                {t.chipText}
                              </p>
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      </>
                    )}
                  </div>
                </div>

                {!chat && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-white/10 pt-4 sm:gap-x-10">
                    <div className="flex items-center gap-1.5">
                      {data.theses.map((_, k) => (
                        <button
                          key={k}
                          type="button"
                          aria-label={`Тезис ${k + 1}`}
                          onClick={() => setStep(k)}
                          className={`h-[calc(5*var(--s))] rounded-full transition-all duration-300 ${k === step ? "team-pulse-bar w-8" : "w-2.5 bg-white/30 hover:bg-white/60"}`}
                        />
                      ))}
                    </div>
                    {data.stats.map((s, k) => (
                      <div key={s.label} className={k === 0 ? "" : "hidden md:block"}>
                        <p className="font-display text-[calc(20*var(--s))] leading-none text-white sm:text-[calc(26*var(--s))]">{marks(s.value)}</p>
                        <p className="mt-1 font-display text-[calc(9*var(--s))] uppercase tracking-[0.1em] text-white sm:text-[calc(10*var(--s))]">{s.label}</p>
                      </div>
                    ))}
                    {/* Как связаться — статично внизу окна (Егор, 2026-09-29),
                        вместо всплывающего выбора по кнопке «Заказать». На
                        телефоне короткие подписи без стрелок — три полные не
                        влезали в строку и налезали друг на друга. */}
                    <div className="w-full lg:ml-auto lg:w-auto">
                      {picking ? (
                        <div className="grid grid-cols-3 gap-1.5 lg:gap-2">
                          <Link href={data.briefHref} className="team-pulse-pick">
                            <span className="sm:hidden">Бриф</span>
                            <span className="hidden sm:inline">Заполнить бриф</span> <i aria-hidden="true">→</i>
                          </Link>
                          <button type="button" className="team-pulse-pick" onClick={() => startOrder("call")}>
                            <span className="sm:hidden">Созвон</span>
                            <span className="hidden sm:inline">Созвон 15 мин</span> <i aria-hidden="true">→</i>
                          </button>
                          <button type="button" className="team-pulse-pick" onClick={() => startOrder("session")}>
                            <span className="sm:hidden">Сессия</span>
                            <span className="hidden sm:inline">Креатив-сессия</span> <i aria-hidden="true">→</i>
                          </button>
                        </div>
                      ) : (
                        <button type="button" className="team-pulse-order font-display" onClick={() => setPicking(true)}>
                          Заказать <i aria-hidden="true">→</i>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
