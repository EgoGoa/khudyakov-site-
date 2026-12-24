import { setFastBeat } from "@/lib/motion";

// Темп переходов между страницами (Егор, 2026-12-24: «нажал — сразу открылась
// новая страница, сначала самое необходимое, остальное по важности»).
//
//   • beginNav — переход начался: на <html> встаёт data-nav, под шапкой бежит
//     тонкая линия (.nav-wait, globals.css; первые 120 мс её не видно, и
//     мгновенный переход проходит без неё). Первая глава новой страницы
//     появится без пауз, рассчитанных на неспешное листание.
//   • arriveNav — адрес сменился.
//   • whenRoutesReady — главные разделы заранее загружены: тяжёлое (видео)
//     ждёт этого момента и не отнимает у них сеть.

const FAST_MS = 1500;
const STUCK_MS = 15000;
let restore = 0;
let stuck = 0;

const clean = (p: string) => p.replace(/\/+$/, "") || "/";
let here = "";
let navigated = false;

/** По сайту уже переходили: новая глава открыта не загрузкой страницы. */
export const hasNavigated = () => navigated;

/** href — куда идём. Якорь или параметр той же страницы — не переход: адрес
 *  раздела не сменится, и линия висела бы до STUCK_MS. */
export function beginNav(href?: string) {
  if (href !== undefined && clean(new URL(href, location.href).pathname) === clean(location.pathname)) return;
  navigated = true;
  document.documentElement.setAttribute("data-nav", "");
  setFastBeat(true);
  window.clearTimeout(restore);
  window.clearTimeout(stuck);
  // Переход отменили (кнопка «назад», обрыв сети) — убираем линию сами.
  stuck = window.setTimeout(arriveNav, STUCK_MS);
}

/** «Назад» и «вперёд»: адрес к этому моменту уже новый. */
export function beginHistoryNav() {
  if (clean(location.pathname) !== here) beginNav();
}

export function arriveNav() {
  here = clean(location.pathname);
  document.documentElement.removeAttribute("data-nav");
  window.clearTimeout(stuck);
  window.clearTimeout(restore);
  restore = window.setTimeout(() => setFastBeat(false), FAST_MS);
}

let ready = false;
const waiting = new Set<() => void>();

export function markRoutesReady() {
  ready = true;
  waiting.forEach((f) => f());
  waiting.clear();
}

export function whenRoutesReady(cb: () => void): () => void {
  if (ready) {
    cb();
    return () => {};
  }
  waiting.add(cb);
  return () => waiting.delete(cb);
}
