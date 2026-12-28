// Цели Яндекс Метрики. Счётчик ставится компонентом YandexMetrika, если задан
// NEXT_PUBLIC_YM_ID; без него все вызовы молча ничего не делают.
import { stripLocale } from "@/i18n/href";
import { getConsent } from "@/lib/consent";

type Ym = (id: number, method: string, ...args: unknown[]) => void;

export function trackGoal(name: string, params?: Record<string, unknown>) {
  const id = Number(process.env.NEXT_PUBLIC_YM_ID);
  // Без согласия на статистику ничего не отправляем и не копим.
  if (!id || getConsent() !== "yes") return;
  // Цель, сработавшая прямо при открытии страницы (кейс), опережает счётчик:
  // ждём его до 10 секунд.
  const send = (triesLeft: number) => {
    try {
      const ym = (window as unknown as { ym?: Ym }).ym;
      if (ym) ym(id, "reachGoal", name, params);
      else if (triesLeft > 0) setTimeout(() => send(triesLeft - 1), 500);
    } catch {}
  };
  send(20);
}

/** Раздел (content, sites, smm, ai, works…) и язык страницы — для целей. */
export function pageParams() {
  return {
    section: stripLocale(window.location.pathname).split("/")[1] || "home",
    lang: document.documentElement.lang,
  };
}

/** Просмотр страницы, открытой внутри сайта без перезагрузки. */
export function trackPage(url: string, referer: string) {
  try {
    const id = Number(process.env.NEXT_PUBLIC_YM_ID);
    const ym = (window as unknown as { ym?: Ym }).ym;
    if (id && ym && getConsent() === "yes") ym(id, "hit", url, { referer, title: document.title });
  } catch {}
}
