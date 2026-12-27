import type { useRouter } from "@/i18n/navigation";
import { sureNavigate } from "@/lib/sure-nav";
import { localizeHref } from "@/i18n/href";
import { currentServiceId } from "../registry";

type Router = ReturnType<typeof useRouter>;
type Base = "brief" | "calculator";

/** Общий адрес (/brief, /calculator) → страница нужной услуги; остальные
 *  адреса не меняет. */
export function serviceHref(href: string): string {
  const m = /^\/(brief|calculator)\/?$/.exec(href);
  return m ? `/${m[1]}/${currentServiceId()}` : href;
}

// Открывает бриф или калькулятор текущей услуги (или заданный адрес). Переход
// мягкий, из предзагруженных страниц; если Safari/сеть его не завершили за
// 6 с — обычная загрузка страницы, чтобы не застрять.
export function openService(router: Router, base: Base, href?: string, replace = false) {
  const target = href ?? `/${base}/${currentServiceId()}`;
  if (replace) {
    router.replace(target);
    window.setTimeout(() => {
      const real = localizeHref(target);
      if (!location.pathname.startsWith(real)) window.location.replace(real);
    }, 6000);
    return;
  }
  sureNavigate(router, target, { fallbackMs: 6000 });
}

export const openBrief = (router: Router, href?: string, replace = false) =>
  openService(router, "brief", href, replace);
