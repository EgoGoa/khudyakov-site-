// Переход между разделами, который не может «застрять» (Егор, 2026-10-09:
// «нажал в шапке на Контент — название сменилось, а страница висит на
// SMM»). router.push в статичной версии сайта ждёт данные страницы с
// хостинга; если запрос оборвался или завис, Next молча оставляет старую
// страницу, а шапка уже показывает новую.
//
//   • Через HARD_FALLBACK_MS (12 с: раньше стояло 5, и на медленной связи
//     перезагрузка обрывала почти готовый переход) проверяем адрес: если мы всё ещё не там, куда
//     шли (и это по-прежнему последний запрошенный переход), загружаем
//     страницу заново обычным переходом браузера.
import type { useRouter } from "@/i18n/navigation";
import { localizeHref } from "@/i18n/href";
import { beginNav } from "@/lib/nav-pace";

type Router = ReturnType<typeof useRouter>;

export const SOFT_NAV_KEY = "hdkv_soft_nav";
const HARD_FALLBACK_MS = 12000;

let latest = 0;
const clean = (p: string) => p.replace(/\/+$/, "") || "/";

/** Страховка для перехода, который уже запускает кто-то другой (например,
 *  <Link>): обычная загрузка, если через HARD_FALLBACK_MS мы не там. */
export function guardNavigation(path: string, ms: number = HARD_FALLBACK_MS) {
  // Роутер next-intl сам добавляет /en; страховке нужен настоящий адрес.
  const href = localizeHref(path);
  const id = ++latest;
  const target = clean(new URL(href, location.href).pathname);
  window.setTimeout(() => {
    if (id !== latest || !navigator.onLine) return;
    if (clean(location.pathname) === target) return;
    // Это всё ещё переход по сайту, а не новый заход: стартовое окно после
    // такой перезагрузки не показываем (см. WelcomeOverlay).
    try {
      sessionStorage.setItem(SOFT_NAV_KEY, "1");
    } catch {
      /* без хранилища окно просто покажется */
    }
    window.location.assign(href);
  }, ms);
}

export function sureNavigate(router: Router, href: string, opts?: { scroll?: boolean; fallbackMs?: number }) {
  beginNav(localizeHref(href));
  guardNavigation(href, opts?.fallbackMs);
  router.push(href, opts);
}
