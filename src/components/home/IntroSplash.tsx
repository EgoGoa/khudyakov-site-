"use client";

import { useEffect, useRef, useState } from "react";
import { sound } from "@/lib/sound";
import { MotionConfig, motion } from "framer-motion";

// Заставка входа: логотип проявляется на запотевшем стекле, которым накрыта
// вся страница, а потом стекло растворяется — и за ним уже собрано меню
// выбора направления.
//
// Почему именно так, а не «картинка на секунду»:
//
//   · Стекло настоящее. Обе половины — это backdrop-filter поверх живой
//     страницы, а не залитый цветом прямоугольник. Поэтому за ними видно
//     размытые контуры главной, и когда створки разъезжаются, сайт не
//     «появляется», а входит в фокус. Залитая подложка такого не даст.
//
//   · Логотип проявляется размытием, а не просто прозрачностью. Он лежит на
//     том же стекле, что и всё остальное: сначала он такая же мутная форма,
//     потом резкая. Это единственный приём, который связывает знак с фоном,
//     а не кладёт его сверху.
//
//   · Стекло растворяется, а не разъезжается (прямое решение Егора). Уход
//     одной плоскостью читается спокойнее: страница выходит из тумана в
//     фокус, без механики створок, которая спорит с самим меню.
//
// Показывается при каждом заходе на сайт, включая обычное обновление
// страницы (F5) — прямая просьба Егора. Единственное исключение —
// prefers-reduced-motion: там заставка не играет вовсе.

const EASE = [0.22, 1, 0.36, 1] as const;

/** Ритм заставки. Знак не появляется целиком — он собирается: сначала точка,
 *  следом буквы по одной. Ни вихря, ни линии под знаком больше нет (просьба
 *  Егора убрать оба) — сборка сама по себе и есть весь эффект. Знак держится
 *  собранным на экране секунду, потом стекло быстро растворяется. */
// Весь знак — около двух секунд вместе с уходом (Егор, 2026-12-26; было 3,5).
const T_DOT = 0.1;
const T_CHARS = 0.2;
const STAGGER = 0.03;
const CHAR_DUR = 0.5;
// Момент, когда собралась последняя буква. 11 = длина "HUD" + ".SERVICE".
const T_SETTLED = T_CHARS + (11 - 1) * STAGGER + CHAR_DUR;
// Знак стоит собранным — его должны успеть прочитать, прежде чем он уйдёт.
// Финальное ТЗ Егора (записано с его слов, «запомни эту задачу»): знак
// стоит по центру 0,5 с, красиво испаряется, и СРАЗУ следом плавно и
// последовательно (карточка за карточкой) появляется меню. «Сразу следом»
// оказалось буквально: меню не должно начинать открываться, пока от знака
// ещё что-то видно на экране — первая попытка запускала обе анимации в один
// момент (T_REVEAL = T_VANISH), и знак с меню были видны одновременно, что
// Егор явно забраковал.
// 2026-12-26: стоит собранным 0,5 с вместо 1,5; порядок «знак, затем меню» прежний.
const HOLD = 0.5;
/** Момент, с которого знак начинает испаряться. */
/** В режиме приложения (иконка на рабочем столе) знак стоит заметно короче:
 *  человек запускает приложение десятки раз, повторно ждать ему незачем. */
const HOLD_APP = 0.35;
/** Уход знака (Егор, 2026-09-26, вариант «A — мягкий» из макета): весь знак
 *  целиком летит на зрителя с разгоном — ×1.8 за 0.9с, размываясь и
 *  растворяясь, — а на его месте вспыхивает и медленно расходится мягкая
 *  дымка (размытая копия знака). Без дымового фильтра и побуквенного
 *  таяния: «очень дизайнерски, без дополнительных эффектов». */
// Уход ускорен (Егор, 2026-09-27: «лого гаснет быстрее»): знак успевает
// погаснуть до того, как под ним проявится меню, и не ложится на карточку.
const D_ZOOM = 0.5;
const ZOOM_TO = 1.8;
const ZOOM_EASE = [0.45, 0, 0.55, 1] as const;
const D_HAZE = 0.9;
/** Меню открывается сразу, как знак полностью растворился — не раньше:
 *  на экране не должно быть одновременно и остатков знака, и уже открытого
 *  меню (просьба Егора после проверки живьём). Дымка — тоже остаток знака,
 *  поэтому ждём и её. */
// Меню встаёт, как только знак улетел и погас (конец рывка D_ZOOM), — пауза
// почти нулевая (Егор, 2026-09-27); дымка доживает уже над меню.

/** Знак собирается CSS-анимацией (globals.css, .splash-*) и есть уже в HTML
 *  с сервера: на медленной сети он виден с первого кадра, а не после
 *  загрузки скриптов. Когда скрипты пришли, спрашиваем у анимации, сколько
 *  она уже идёт, и ждём только остаток. */
function elapsedOf(el: Element | null): number {
  const t = el?.getAnimations?.()[0]?.currentTime;
  return typeof t === "number" ? t / 1000 : 0;
}
/** Если знак давно собран — пауза перед уходом, с: чтобы не дёрнулся. */
const MIN_HOLD = 0.15;

/** Слово знака посимвольно. Градиент `.brand-word` идёт по всему слову
 *  сразу, а посимвольная анимация требует отдельного элемента на букву —
 *  поэтому цвет каждой буквы считается как срез того же градиента по её
 *  позиции. Глазом это тот же переход, но каждая буква теперь своя. */
const HEAD = "HUD";
const TAIL = ".SERVICE";
const TAIL_FROM = [124, 242, 176] as const; // #7cf2b0
const TAIL_TO = [16, 185, 129] as const; // #10b981

const CHARS = [
  ...HEAD.split("").map((ch) => ({ ch, color: "var(--color-paper, #f5f5f2)", glow: "rgba(0,210,255,0.35)" })),
  ...TAIL.split("").map((ch, i) => {
    const t = TAIL.length > 1 ? i / (TAIL.length - 1) : 0;
    const rgb = TAIL_FROM.map((c, k) => Math.round(c + (TAIL_TO[k] - c) * t));
    return { ch, color: `rgb(${rgb.join(",")})`, glow: `rgba(${rgb.join(",")},0.5)` };
  }),
];

// Раньше заставка запоминала показ в localStorage и играла только один раз
// до следующего деплоя — Егор попросил обратное: пусть отыгрывает при
// каждом заходе, включая обычное обновление страницы (F5). Ничего больше не
// хранится, единственное, что решает, играть ли заставку, —
// prefers-reduced-motion в эффекте ниже.


export default function IntroSplash({
  onReveal,
  skip = false,
}: {
  /** Створки пошли врозь — самое время начать собирать меню под ними. */
  onReveal: () => void;
  /** Клик «не ждать» (Егор, 2026-10-03): знак мягко гаснет за 0.3с, меню
   *  открывается сразу. */
  skip?: boolean;
}) {
  const [leaving, setLeaving] = useState(false);
  const lastChar = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(true);
  const timers = useRef<number[]>([]);
  const revealed = useRef(false);

  // Колбэки в ref: сцена заводится один раз по таймерам, и перерисовка
  // родителя (а она тут будет — меню начинает собираться) не должна
  // перезапускать таймеры с нуля.
  // onReveal у окна всегда делает одно и то же — хватает первого.
  const cb = useRef({ onReveal });

  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    const hold = window.matchMedia("(display-mode: standalone)").matches || nav.standalone ? HOLD_APP : HOLD;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- разовая проверка при монтировании
      setPlaying(false);
      cb.current.onReveal();
      return;
    }
    // Ветер на появлении знака. На самом первом заходе браузер его не
    // пропустит (звук разрешается только после клика), зато слышно при
    // повторном показе заставки в той же вкладке.
    const elapsed = elapsedOf(lastChar.current);
    const vanish = Math.max(T_SETTLED + hold - elapsed, MIN_HOLD);
    const wind = window.setTimeout(() => {
      if (elapsed < T_CHARS) sound()?.introWind();
    }, Math.max(T_DOT - elapsed, 0) * 1000);
    const leave = window.setTimeout(() => setLeaving(true), vanish * 1000);
    const a = window.setTimeout(() => {
      revealed.current = true;
      cb.current.onReveal();
    }, (vanish + D_ZOOM * 0.85) * 1000);
    const b = window.setTimeout(() => setPlaying(false), (vanish + D_HAZE + 0.2) * 1000);
    timers.current = [wind, leave, a, b];
    return () => timers.current.forEach((t) => window.clearTimeout(t));
  }, []);

  useEffect(() => {
    if (!skip) return;
    timers.current.forEach((t) => window.clearTimeout(t));
    if (!revealed.current) {
      revealed.current = true;
      cb.current.onReveal();
    }
    const t = window.setTimeout(() => setPlaying(false), 320);
    return () => window.clearTimeout(t);
  }, [skip]);

  if (!playing) return null;

  return (
    // Заставка всегда играет полностью, на любом уровне устройства: в режиме
    // reducedMotion (MotionTier, mid/low) framer прыгает сразу в последний
    // кадр ключей — знак оказывался сдвинутым вверх, буквы — не на месте.
    // Она идёт около 2 с, это дёшево даже для слабого железа.
    <MotionConfig reducedMotion="never">
    <motion.div
      animate={{ opacity: skip ? 0 : 1, filter: skip ? "blur(10px)" : "blur(0px)" }}
      transition={{ duration: 0.3, ease: EASE }}
      // По центру экрана — финальное ТЗ Егора. Меню теперь начинает
      // открываться только в момент, когда знак уже начал таять (T_REVEAL =
      // T_VANISH), а не стоит рядом с ним несколько секунд — поэтому знаку
      // больше незачем подстраиваться под будущее место карточек, конфликта
      // с ними нет.
      // Живёт внутри стеклянного стартового окна (WelcomeOverlay), а не на
      // весь экран: стекло даёт само окно, своего слоя стекла тут больше нет.
      initial={false}
      className="splash-root pointer-events-none absolute inset-0 z-[2] flex items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <div className="relative grid place-items-center">
        {/* Знак собирается на месте, поэтому вся сборка живёт в одном
            контейнере. Он же на выходе слегка поднимается целиком (тот же
            дрейф дыма вверх), но гаснет не сразу весь — каждая буква тает
            по отдельности, тем же приёмом, что и вставала: см. `lifespan`
            на буквах ниже. Турбулентность выше рвёт уже тающие буквы на
            волокна поверх этого. */}
        {/* Дымка: размытая копия знака. Появляется в момент рывка и медленно
            расходится — «как будто немножко дымки осталось». */}
        <motion.div
          className="pointer-events-none absolute flex items-center gap-[0.3em] text-[clamp(1.5rem,5.6vw,3.4rem)] sm:gap-[0.35em]"
          style={{ filter: "blur(16px)" }}
          initial={{ opacity: 0, scale: 1 }}
          animate={leaving ? { opacity: [0, 0.3, 0], scale: [1, 1.45, 2.3] } : { opacity: 0, scale: 1 }}
          transition={{ duration: D_HAZE, times: [0, 0.29, 1], ease: ["easeOut", "easeOut"], delay: leaving ? 0.08 : 0 }}
          aria-hidden="true"
        >
          <span className="inline-block h-[0.2em] w-[0.2em] shrink-0 rounded-full brand-dot" />
          <span className="font-display uppercase leading-none tracking-tight">
            {CHARS.map((c, i) => (
              <span key={i} style={{ color: c.color }}>{c.ch}</span>
            ))}
          </span>
        </motion.div>

        {/* Сам знак: собирается по буквам, стоит, и уходит целиком — рывком
            на зрителя с размытием и растворением. */}
        <motion.div
          className="relative flex flex-col items-center"
          initial={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
          animate={leaving ? { scale: ZOOM_TO, opacity: 0, filter: "blur(12px)" } : { scale: 1, opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: D_ZOOM, ease: ZOOM_EASE }}
        >
        {/* Размер знака. Нижняя граница clamp рассчитана на телефон: корневой
            размер там 14.4px, поэтому 2.1rem даёт ~30px — знак остаётся
            крупным, но с полями по краям, а не встык к рамке экрана. */}
        {/* В 2 раза меньше прежнего размера — просьба Егора: знак был
            слишком крупным для заставки. */}
        <div className="relative flex items-center gap-[0.3em] text-[clamp(1.5rem,5.6vw,3.4rem)] sm:gap-[0.35em]">
          {/* Точка. Приходит первой и бьёт двумя расходящимися кольцами —
              это отсчёт, после которого начинают вставать буквы. На выходе
              тает первой же, тем же приёмом, что и буквы (см. lifespan). */}
          <span
            className="splash-dot relative inline-block h-[0.2em] w-[0.2em] shrink-0 rounded-full brand-dot"
            style={{ animationDelay: `${T_DOT}s` }}
          >
            {[0, 0.28].map((off) => (
              <span
                key={off}
                className="splash-ring absolute inset-0 rounded-full"
                style={{ border: "2px solid rgba(52,211,153,0.75)", animationDelay: `${T_DOT + 0.25 + off}s` }}
              />
            ))}
          </span>

          {/* Буквы. На входе каждая встаёт из размытия, снизу и с наклоном
              по оси X, волной слева направо (STAGGER). На выходе — та же
              анимация зеркально (просьба Егора: исчезновение должно быть
              «такое же», не другое): тот же наклон по X, но в обратную
              сторону, та же волна (STAGGER_OUT). Резким это раньше делала
              не сама форма движения, а слишком сильный дымовой фильтр (см.
              feDisplacementMap выше, амплитуда уже уменьшена) и жёсткая
              кривая на самой прозрачности (та теперь easeInOut, а не EASE,
              ниже в transition) — форму движения трогать не нужно было. */}
          <span className="font-display uppercase leading-none tracking-tight" style={{ perspective: 600 }}>
            {CHARS.map((c, i) => (
              <span
                key={i}
                ref={i === CHARS.length - 1 ? lastChar : undefined}
                className="splash-char inline-block"
                style={{
                  color: c.color,
                  textShadow: `0 0 28px ${c.glow}, 0 0 70px rgba(0,0,0,0.5)`,
                  animationDuration: `${CHAR_DUR}s`,
                  animationDelay: `${(T_CHARS + i * STAGGER).toFixed(3)}s`,
                }}
              >
                {c.ch}
              </span>
            ))}
          </span>

        </div>
        </motion.div>
      </div>
    </motion.div>
    </MotionConfig>
  );
}
