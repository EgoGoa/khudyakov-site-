"use client";

import { useEffect, useRef } from "react";

/** Мельче 60% не делаем: дальше читаемость важнее. */
const FLOOR = 0.6;

/** Заголовок, в котором самое длинное слово шире колонки, уменьшается целиком,
 *  а не вылезает за карточку и не рвётся посреди слова («ИНСТРУМЕНТ»,
 *  «ЕДИНСТВЕННОЕ»). Остальные заголовки остаются как заданы в вёрстке.
 *  Замер один на загрузку, на готовность шрифта и на смену ширины колонки. */
export function useFitHeading<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const h = ref.current;
    const box = h?.parentElement;
    if (!h || !box) return;
    let width = -1;

    const fit = () => {
      h.style.fontSize = "";
      const free = h.clientWidth;
      if (!free) return;
      h.style.width = "min-content";
      const word = h.offsetWidth;
      h.style.width = "";
      if (word <= free) return;
      const size = parseFloat(getComputedStyle(h).fontSize);
      h.style.fontSize = `${Math.floor(size * Math.max(FLOOR, free / word) * 10) / 10 - 0.2}px`;
    };

    const ro = new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      fit();
    });
    ro.observe(box);
    let live = true;
    void document.fonts?.ready.then(() => live && fit());
    return () => {
      live = false;
      ro.disconnect();
    };
  }, []);

  return ref;
}
