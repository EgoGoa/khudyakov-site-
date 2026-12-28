// Согласие на статистику (Яндекс Метрика и её cookie). Пока человек не выбрал,
// и после отказа Метрика не загружается совсем. Выбор хранится в браузере,
// сменить его можно по ссылке «Настройки cookie» в подвале.
import { useSyncExternalStore } from "react";

export type Consent = "yes" | "no" | null;

const KEY = "hdkv_stat_consent";
const EVENT = "hdkv:consent";
// Хранилище может быть закрыто настройками браузера — тогда помним до перезагрузки.
let memory: Consent = null;
let asking = false;

export function getConsent(): Consent {
  if (typeof window === "undefined") return null;
  try {
    const v = localStorage.getItem(KEY);
    return v === "yes" || v === "no" ? v : memory;
  } catch {
    return memory;
  }
}

/** Стирает cookie и записи Метрики, оставшиеся от прошлых посещений. */
export function clearYm() {
  const host = window.location.hostname.replace(/^www\./, "");
  for (const c of document.cookie.split(";")) {
    const name = c.split("=")[0].trim();
    if (!name.startsWith("_ym")) continue;
    for (const domain of ["", `;domain=${host}`, `;domain=.${host}`]) {
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/${domain}`;
    }
  }
  try {
    Object.keys(localStorage).filter((k) => k.startsWith("_ym")).forEach((k) => localStorage.removeItem(k));
  } catch {}
}

export function setConsent(value: "yes" | "no") {
  const wasOn = getConsent() === "yes";
  memory = value;
  asking = false;
  try {
    localStorage.setItem(KEY, value);
  } catch {}
  if (value === "no") {
    clearYm();
    // Уже работающий счётчик не выгрузить — открываем страницу заново без него.
    if (wasOn) return window.location.reload();
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Показать окно выбора снова (ссылка в подвале). */
export function askConsent() {
  asking = true;
  window.dispatchEvent(new Event(EVENT));
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};

export const useConsent = (): Consent => useSyncExternalStore(subscribe, getConsent, () => null);
/** Показывать ли окно: "asked" — открыли ссылкой в подвале, "first" — выбора ещё не было. */
export const useConsentAsk = (): "asked" | "first" | null =>
  useSyncExternalStore(subscribe, () => (asking ? "asked" : getConsent() === null ? "first" : null), () => null);
