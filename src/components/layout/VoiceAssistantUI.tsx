"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import NanoWave from "@/components/ui/NanoWave";
import { CloseIcon, PhoneIcon, SendIcon, TelegramIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { CONTACTS } from "@/lib/voice/intents";
import { getVoiceLevel, setVoiceState, useVoiceState, voice } from "@/lib/voice/store";
import { tr } from "@/i18n/tr";

// Подсказки, которые по очереди тихо проявляются под волной в окне.
const HINTS = [
  "Скажи «дальше» или «назад»",
  "«Следующая страница»",
  "«Покажи третий блок»",
  "«Открой сайты»",
  "«Покажи цены»",
  "Спроси: сколько стоит ролик?",
  "«Отмени» — вернёт, как было",
  "«Позвони продюсеру»",
  "«Стоп» — выключить голос",
];

/** Волна-кнопка: полупрозрачная в покое, проявляется при наведении и
 *  когда голос включён; раскачивается сильнее, пока слушает или говорит. */
function VoiceWaveButton({ width, height, from, to, inStage = false }: { width: number; height: number; from: string; to: string; inStage?: boolean }) {
  const s = useVoiceState();
  const live = s.status === "listening" || s.status === "speaking";
  // Выключенная волна в покое (Егор, 2026-10-10): чуть подвижная и с редкими
  // искрами, но без лишней нагрузки — ~11 кадров в секунду; на средних и
  // слабых устройствах по-прежнему один неподвижный кадр.
  const [lite, setLite] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- класс устройства известен только в браузере
    setLite(html.hasAttribute("data-lite") || html.hasAttribute("data-mid"));
  }, []);
  return (
    <button
      type="button"
      // Внутри окна (вайб-анкета) волна только включает голос и перебивает:
      // без знакомства и без окна ассистента поверх.
      onClick={() => voice.tap(inStage)}
      aria-label={s.enabled ? "Открыть окно ассистента" : "Включить голосовое управление"}
      className={`voice-sphere ${live ? "is-listening" : ""} ${s.enabled ? "is-active" : ""}`}
      style={{ "--g-from": from, "--g-to": to } as CSSProperties}
    >
      <span className="voice-sphere-core relative grid place-items-center">
        <NanoWave width={width} height={height} from={from} to={to} hot={live} pulse={s.pulse} level={getVoiceLevel} particles={!lite} moteRate={0.3} idleFrameMs={90} sleepy resting={lite && !s.enabled} />
      </span>
    </button>
  );
}

/** Волна с тем, что над ней: приглашение включить голос или короткая
 *  подпись — что услышано и что ответил ассистент (пока окно закрыто). */
export function VoiceDock({
  width,
  height,
  from,
  to,
  waveOnly = false,
}: {
  width: number;
  height: number;
  from: string;
  to: string;
  /** Только волна, без приглашения и подписей над ней (вайб-окно). */
  waveOnly?: boolean;
}) {
  // На телефоне волна вдвое меньше (Егор, 2026-09-27): полноразмерная
  // закрывала низ экрана. Рисуем меньший холст, а не сжимаем CSS-ом, —
  // так линии остаются чёткими.
  const phone = usePhone();
  // Наведение на волну — над ней по очереди всплывают варианты вопросов.
  const [hover, setHover] = useState(false);
  // В полтора раза уже при той же высоте (Егор, 2026-10-03): растянутая
  // волна читалась жидко, плотная — живее. Касается всех мест: стартовое
  // меню, вайб-окно и плавающая волна на странице.
  width = Math.round(width / 1.5);
  if (phone) {
    width = Math.round(width / 2);
    height = Math.round(height / 2);
  }
  return (
    <div
      className="voice-dock"
      data-voice-ui
      style={{ "--g-from": from, "--g-to": to } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      {!waveOnly && <VoiceInvite />}
      {!waveOnly && <VoiceCaption hover={hover} />}
      <VoiceWaveButton width={width} height={height} from={from} to={to} inStage={waveOnly} />
    </div>
  );
}

function usePhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return phone;
}

function VoiceInvite() {
  const s = useVoiceState();
  return (
    <AnimatePresence>
      {s.invite && !s.enabled && (
        <motion.div
          key="invite"
          className="voice-invite"
          initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: 6, filter: "blur(4px)" }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="voice-invite-text">
            Управляй сайтом голосом
            {/* Голосовое управление пока в бете (Егор, 2026-09-29). */}
            <span className="beta-badge">Beta</span>
          </span>
          <button type="button" className="voice-invite-on" onClick={() => voice.enable()}>
            Включить
          </button>
          <button type="button" className="voice-invite-x" aria-label="Не сейчас" onClick={() => voice.dismissInvite()}>
            <CloseIcon />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Подсказки над волной — что можно спросить у ассистента. Только при
// наведении на волну; в покое над ней пусто (Егор, 2026-10-03).
const DOCK_HINTS = [
  "Скажи «следующий блок» — пролистаю",
  "«Страница лендингов» — открою",
  "«Напиши Алисе» — открою чат",
  "«Нажми подробнее» — нажму за тебя",
  "«Покажи цены на SMM»",
  "«Отмени» — верну, как было",
  "«В шапку» — наверх страницы",
  "Спроси: сколько стоит ролик?",
];

function VoiceCaption({ hover }: { hover: boolean }) {
  const s = useVoiceState();
  const [shown, setShown] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const last = s.turns.at(-1);
  const text = s.live || last?.text || "";
  const mine = Boolean(s.live) || last?.role === "user";

  // Подпись живёт, пока идёт разговор, и гаснет через 3 с тишины.
  useEffect(() => {
    if (!text) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- показ по внешнему событию (новая реплика), не производное состояние
    setShown(true);
    setHint(null);
    if (s.status === "thinking" || s.status === "speaking") return;
    const t = window.setTimeout(() => setShown(false), 3000);
    return () => window.clearTimeout(t);
  }, [text, s.status]);

  // Пока курсор на волне — подсказки сменяют друг друга каждые 2.6 с,
  // с новой при каждом наведении. Пока висит приглашение «Включить»,
  // подсказки молчат, чтобы не было двух плашек.
  // Только когда голос включён: выключенная волна молчит (Егор, 2026-10-09).
  const quiet = hover && s.enabled && !s.panelOpen && !s.invite && !shown;
  const hintAt = useRef(0);
  useEffect(() => {
    if (!quiet) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- подсказка гаснет вместе с наведением
      setHint(null);
      return;
    }
    const next = () => setHint(DOCK_HINTS[hintAt.current++ % DOCK_HINTS.length]);
    next();
    const tick = window.setInterval(next, 2600);
    return () => window.clearInterval(tick);
  }, [quiet]);

  const visible = s.enabled && !s.panelOpen && shown && Boolean(text);
  const line = visible ? (s.status === "thinking" ? "Думаю…" : text) : quiet ? hint : null;
  return (
    <AnimatePresence mode="wait">
      {line && (
        <motion.p
          key={visible ? "caption" : line}
          className={`voice-caption ${visible && mine ? "voice-caption--me" : ""} ${visible ? "" : "voice-caption--hint"}`}
          initial={{ opacity: 0, y: 6, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -4, filter: "blur(6px)" }}
          transition={{ duration: 0.5, ease: [0.45, 0, 0.15, 1] }}
          aria-live="polite"
        >
          {line}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/** Встроенная волна для стартовой сцены: пока она на экране, плавающая
 *  прячется. */
export function InlineVoiceSphere({
  from,
  to,
  width = 240,
  height = 56,
  waveOnly = false,
}: {
  from: string;
  to: string;
  width?: number;
  height?: number;
  waveOnly?: boolean;
}) {
  useEffect(() => {
    setVoiceState((st) => ({ inlineCount: st.inlineCount + 1 }));
    return () => setVoiceState((st) => ({ inlineCount: Math.max(0, st.inlineCount - 1) }));
  }, []);
  return <VoiceDock width={width} height={height} from={from} to={to} waveOnly={waveOnly} />;
}

/** Окно ассистента по центру экрана (Егор: «никаких чатов, никаких слов —
 *  просто красиво»). В центре — большая волна, по краям ~20% воздуха; под
 *  ней одна тихая строка: что ты сказал, что ответил ассистент, а в паузах —
 *  подсказки, что можно сказать. Каждая проявляется и растворяется. */
export function VoicePanel({ from, to }: { from: string; to: string }) {
  const s = useVoiceState();
  const [draft, setDraft] = useState("");
  const ref = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const hot = s.status === "listening" || s.status === "speaking";

  return (
    <motion.div
      role="dialog"
      aria-label="Голосовой ассистент"
      className="voice-stage fixed z-[110]"
      data-voice-ui
      style={{ "--g-from": from, "--g-to": to } as CSSProperties}
      initial={{ opacity: 0, scale: 0.96, filter: "blur(10px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      exit={{ opacity: 0, scale: 0.97, filter: "blur(8px)" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="beta-badge voice-stage-beta">Beta</span>
      <button type="button" onClick={() => voice.closePanel()} aria-label="Закрыть" className="voice-stage-close">
        <CloseIcon />
      </button>

      <div ref={ref} className="voice-stage-wave">
        {w > 0 && (
          <button
            type="button"
            onClick={() => voice.tap(true)}
            aria-label={s.enabled ? "Перебить ассистента" : "Включить голос"}
            className="voice-sphere"
          >
            <NanoWave
              // Вдвое меньше прежнего (Егор, 2026-09-28): волна в окне
              // ассистента не должна заполнять всё окно.
              width={Math.round(w * 0.3)}
              height={Math.round(Math.min(65, w * 0.15))}
              from={from}
              to={to}
              hot={hot}
              pulse={s.pulse}
              sparkle
              level={getVoiceLevel}
            />
          </button>
        )}
      </div>

      <VoiceTicker />

      {s.contact && (
        <div className="voice-stage-contact">
          <ContactButton kind={s.contact} />
        </div>
      )}

      {!s.canListen && (
        <form
          className="voice-input"
          onSubmit={(e) => {
            e.preventDefault();
            voice.send(draft);
            setDraft("");
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Напиши, что нужно…"
            aria-label="Сообщение ассистенту"
            enterKeyHint="send"
          />
          <button type="submit" aria-label="Отправить" disabled={!draft.trim()}>
            <SendIcon />
          </button>
        </form>
      )}
    </motion.div>
  );
}

/** Одна тихая строка под волной. Приоритет: что слышно прямо сейчас →
 *  свежая реплика (2.8 с) → предупреждение → подсказки по кругу. */
function VoiceTicker() {
  const s = useVoiceState();
  const [hint, setHint] = useState(0);
  const [fresh, setFresh] = useState<{ id: number; text: string; me: boolean } | null>(null);
  const turns = s.turns.length;
  const last = s.turns.at(-1);

  useEffect(() => {
    if (!last) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- показ по внешнему событию (новая реплика)
    setFresh({ id: turns, text: last.text, me: last.role === "user" });
    const t = window.setTimeout(() => setFresh(null), 2800);
    return () => window.clearTimeout(t);
  }, [turns, last]);

  useEffect(() => {
    const t = window.setInterval(() => setHint((h) => (h + 1) % HINTS.length), 2600);
    return () => window.clearInterval(t);
  }, []);

  let key: string;
  let text: string;
  let me = false;
  if (s.live) {
    key = "live";
    text = s.live;
    me = true;
  } else if (s.status === "thinking") {
    key = "think";
    text = "…";
  } else if (fresh) {
    key = `turn-${fresh.id}`;
    text = fresh.text;
    me = fresh.me;
  } else if (s.notice) {
    key = "notice";
    text = s.notice;
  } else if (!s.enabled) {
    key = `off-${hint % 2}`;
    text = hint % 2 ? HINTS[hint] : s.canListen ? "Коснись волны — и говори" : "Напиши, что нужно";
  } else {
    key = `hint-${hint}`;
    text = HINTS[hint];
  }

  return (
    <div className="voice-ticker" aria-live="polite">
      <AnimatePresence mode="wait">
        <motion.p
          key={key}
          className={`voice-ticker-line ${me ? "is-me" : ""}`}
          initial={{ opacity: 0, y: 6, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -4, filter: "blur(6px)" }}
          transition={{ duration: 0.6, ease: [0.45, 0, 0.15, 1] }}
        >
          {text}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

function ContactButton({ kind }: { kind: "call" | "telegram" | "whatsapp" }) {
  const map = {
    call: { href: `tel:${CONTACTS.phone}`, label: tr("Позвонить продюсеру"), icon: <PhoneIcon /> },
    telegram: { href: CONTACTS.telegram, label: "Открыть Телеграм", icon: <TelegramIcon /> },
    whatsapp: { href: CONTACTS.whatsapp, label: "Открыть WhatsApp", icon: <WhatsAppIcon /> },
  }[kind];
  return (
    <a
      href={map.href}
      target={kind === "call" ? undefined : "_blank"}
      rel="noopener noreferrer"
      className="voice-contact btn-neon"
    >
      {map.icon}
      {map.label}
    </a>
  );
}
