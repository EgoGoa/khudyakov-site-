"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import LeadModal from "@/components/home/LeadModal";
import { OPEN_LEAD_EVENT } from "@/lib/lead";
import { currentBriefHref, rememberService } from "@/features/brief/registry";
import { openBrief, openService } from "@/features/brief/lib/navigate";
import { stripLocale } from "@/i18n/href";

// Единое окно заявки. Открывается событием openLead() и любой ссылкой на
// бриф (/brief…) на сайте: вместо прямого перехода посетитель видит выбор,
// как удобнее обсудить проект. Ссылка с data-lead-direct (сама кнопка
// «Заполнить бриф» в окне) и ссылки на страницах брифа ведут напрямую.
export default function GlobalLead() {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => rememberService(pathname ?? ""), [pathname]);
  const [open, setOpen] = useState(false);
  const [briefHref, setBriefHref] = useState("/brief");
  const [screen, setScreen] = useState<"choice" | "call">("choice");

  // Страницы брифов и калькуляторов заранее готовит NavPilot, в общей очереди.

  useEffect(() => {
    const show = (href?: string, start: "choice" | "call" = "choice") => {
      const target = href || currentBriefHref();
      setScreen(start);
      setBriefHref(target);
      // Пока человек читает окно, бриф уже едет.
      router.prefetch(target);
      setOpen(true);
    };
    const onEvent = (e: Event) => {
      const d = (e as CustomEvent<{ briefHref?: string; screen?: "choice" | "call" }>).detail;
      show(d?.briefHref, d?.screen);
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.hasAttribute("data-lead-direct")) return;
      const href = a.getAttribute("href") ?? "";
      // Общая ссылка на калькулятор — сразу на калькулятор текущей услуги.
      if (/^(\/en)?\/calculator\/?$/.test(href) && !a.closest(".crumbs")) {
        e.preventDefault();
        e.stopPropagation();
        openService(router, "calculator");
        return;
      }
      // Английские кнопки «Обсудить проект» без услуги — сразу в бриф услуги.
      if (/^\/en\/brief\/?$/.test(href) && !a.closest(".crumbs")) {
        e.preventDefault();
        e.stopPropagation();
        openBrief(router);
        return;
      }
      if (!/^\/brief(\/[a-z-]+)?\/?$/.test(href)) return;
      if (stripLocale(window.location.pathname).startsWith("/brief")) return;
      const bare = /^\/brief\/?$/.test(href);
      const target = bare ? currentBriefHref() : href;
      e.preventDefault();
      e.stopPropagation();
      // Ссылка, где написано «бриф», ведёт сразу в бриф текущей категории;
      // остальные («Обсудить проект») открывают окно выбора способа связи.
      if (/бриф/i.test(a.textContent ?? "") || /бриф/i.test(a.getAttribute("aria-label") ?? "")) openBrief(router, target);
      else show(target);
    };
    window.addEventListener(OPEN_LEAD_EVENT, onEvent);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener(OPEN_LEAD_EVENT, onEvent);
      document.removeEventListener("click", onClick, true);
    };
  }, [router]);

  return <LeadModal key={screen} initialScreen={screen} open={open} onClose={() => setOpen(false)} briefHref={briefHref} />;
}
