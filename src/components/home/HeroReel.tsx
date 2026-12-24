"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { markMediaReady } from "@/lib/boot-sequence";
import { whenRoutesReady } from "@/lib/nav-pace";

// Шоурил за заголовком шапки. Егор (2026-10-03): он должен включаться сразу —
// при любой скорости интернета, с VPN и без. Поэтому:
//
//  1. Ролик лежит на самом сайте (никакого YouTube и чужих серверов).
//     <video> с кадром-постером стоит в HTML с первой секунды, а сам файл
//     начинает качаться следом за страницами разделов (NavPilot), не позже
//     чем через 2,5 с. Егор, 2026-12-24: сначала необходимое, потом по
//     важности. Раньше ролик шёл первым и занимал всю сеть, и нажатия в
//     шапке ждали его по 3–5 с. Телефон качает сразу свой файл.
//  2. Сначала всегда играет лёгкая нарезка (640px, ~290 кбит/с, moov-атом
//     в начале файла — играет, не дожидаясь конца загрузки). Кадр-постер
//     под ним держит место, пока идут первые байты.
//  3. На широком экране с нормальной связью следом тихо догружается
//     полноразмерная версия и подменяется плавным наплывом — без чёрной
//     вспышки и скачка кадра. Если связь не тянет, остаётся лёгкая: она
//     размыта и увеличена, так что на глаз почти не отличается.
//  4. Если браузер не дал автозапуск (экономия заряда в iOS, например),
//     ролик запускается первым же касанием или прокруткой.

const LITE = "/video/showreel-hero-mobile.mp4";
const HD = "/video/showreel-hero.mp4";
const POSTER = "/images/showreel-frame.jpg";
// Телефон (< 900px): та же нарезка, но затемнена на 40% и размыта на ~30%
// ПРЯМО В ФАЙЛЕ (Егор, 2026-10-03). CSS-фильтры на видео на телефонах сняты
// (iOS падает по памяти GPU, см. .hero-media в globals.css), поэтому эффект
// запечён ffmpeg-ом: gblur sigma 2.8 + яркость ×0.6. Десктоп этот файл не
// видит — у него свой CSS-фильтр на лёгкой версии и HD поверх.
const PHONE = "/video/showreel-hero-phone.mp4";
const POSTER_PHONE = "/images/showreel-frame-phone.jpg";

type Conn = { saveData?: boolean; effectiveType?: string };

function canUpgrade() {
  if (window.innerWidth < 900) return false;
  const c = (navigator as Navigator & { connection?: Conn }).connection;
  if (c?.saveData) return false;
  return !/^(slow-2g|2g|3g)$/.test(c?.effectiveType ?? "");
}

export default function HeroReel({ className }: { className: string }) {
  const liteRef = useRef<HTMLVideoElement>(null);
  const hdRef = useRef<HTMLVideoElement>(null);
  const [hdMounted, setHdMounted] = useState(false);
  const [hdShown, setHdShown] = useState(false);
  const [liteGone, setLiteGone] = useState(false);

  // Телефон: свой кадр-постер раньше первой отрисовки.
  useLayoutEffect(() => {
    if (liteRef.current && window.innerWidth < 900) liteRef.current.poster = POSTER_PHONE;
  }, []);

  useEffect(
    () =>
      whenRoutesReady(() => {
        const v = liteRef.current;
        if (!v || v.getAttribute("src")) return;
        v.src = window.innerWidth < 900 ? PHONE : LITE;
        v.play().catch(() => {});
      }),
    [],
  );

  // Автозапуск: событие canplay могло прийти ещё до гидрации — тогда
  // обработчик React его не увидел, поэтому состояние проверяем сами.
  useEffect(() => {
    const v = liteRef.current;
    if (!v) return;
    if (v.readyState >= 3) markMediaReady();
    const kick = () => {
      if (v.paused && v.getAttribute("src")) v.play().catch(() => {});
    };
    kick();
    // Автозапуск запрещён — ждём первого жеста и запускаем.
    const events = ["pointerdown", "touchstart", "keydown", "scroll"] as const;
    const unlock = () => {
      kick();
      events.forEach((e) => window.removeEventListener(e, unlock));
    };
    events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, unlock));
  }, []);

  // Апгрейд до полного качества: только когда лёгкая версия уже играет, а
  // связь и экран позволяют. 4 МБ полной версии не должны спорить за сеть со
  // скриптами и картинками, поэтому ждём полной загрузки страницы и
  // небольшой паузы, и качаем, только если шапка ещё на экране.
  useEffect(() => {
    const v = liteRef.current;
    if (!v || !canUpgrade()) return;
    let timer = 0;
    let io: IntersectionObserver | null = null;
    const whenVisible = () => {
      io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io?.disconnect();
        setHdMounted(true);
      });
      io.observe(v);
    };
    const afterLoad = () => {
      timer = window.setTimeout(whenVisible, 1200);
    };
    const start = () => {
      if (document.readyState === "complete") afterLoad();
      else window.addEventListener("load", afterLoad, { once: true });
    };
    if (!v.paused && v.readyState >= 3) start();
    else v.addEventListener("playing", start, { once: true });
    return () => {
      v.removeEventListener("playing", start);
      window.removeEventListener("load", afterLoad);
      io?.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  // Полная версия загрузилась: встаёт на то же место ролика, а показывается
  // наплывом, когда реально пошла картинка (событие `playing`), и только
  // потом лёгкая убирается. Опираться на промис play() нельзя: стартовое
  // окно сайта (welcome-freeze) ставит все ролики на паузу, и промис тогда
  // отклоняется — полная версия так и оставалась невидимой.
  useEffect(() => {
    const hd = hdRef.current;
    const lite = liteRef.current;
    if (!hdMounted || !hd || !lite) return;
    let t = 0;
    const reveal = () => {
      setHdShown(true);
      t = window.setTimeout(() => {
        lite.pause();
        setLiteGone(true);
      }, 800);
    };
    const swap = () => {
      try {
        hd.currentTime = (lite.currentTime + 0.25) % (hd.duration || Infinity);
      } catch {}
      hd.play().catch(() => {});
    };
    hd.addEventListener("playing", reveal, { once: true });
    hd.addEventListener("canplaythrough", swap, { once: true });
    return () => {
      hd.removeEventListener("playing", reveal);
      hd.removeEventListener("canplaythrough", swap);
      window.clearTimeout(t);
    };
  }, [hdMounted]);

  return (
    <>
      {!liteGone && (
        <video
          ref={liteRef}
          data-hero-reel=""
          className={className}
          poster={POSTER}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-label="Шоурил HUD.SERVICE"
          onCanPlay={markMediaReady}
          onError={markMediaReady}
        />
      )}
      {hdMounted && (
        <video
          ref={hdRef}
          data-hero-reel=""
          className={className}
          style={{ opacity: hdShown ? 1 : 0, transitionProperty: "filter, opacity", transitionDuration: "0.5s, 0.7s" }}
          src={HD}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        />
      )}
    </>
  );
}
