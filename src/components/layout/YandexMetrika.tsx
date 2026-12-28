"use client";

import Script from "next/script";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { clearYm, getConsent, useConsent } from "@/lib/consent";
import { pageParams, trackGoal, trackPage } from "@/lib/ym";

const YM_ID = process.env.NEXT_PUBLIC_YM_ID;

// Счётчик загружается только после согласия (lib/consent, CookieConsent).
// Яндекс Метрика (открывается без VPN у российской аудитории): визиты,
// Вебвизор, карта кликов и скроллинга. Цели, которые не привязаны к одному
// месту в коде, ловятся здесь общим слушателем — так новая форма или кнопка
// связи попадает в статистику без правок в каждом файле:
//   · клики по Telegram / WhatsApp / телефону / почте;
//   · «Выбрать план», «Заказать», «Заказать звонок»;
//   · главная кнопка первого экрана;
//   · показ цен (price_view);
//   · успешная отправка любой формы и вопрос голосовому помощнику (обёртка
//     над fetch, ответ не трогает). Адресов по два: на reg.ru статическая
//     сборка подменяет /api/lead на /lead.php, а /api/voice на /voice.php.
const LEAD_URL = /\/(api\/lead|lead\.php)(\?|$)/;
const VOICE_URL = /\/(api\/voice|voice\.php)(\?|$)/;

/** Какая форма отправлена (call, consult, brief-sites…). Только тип: имя и
 *  контакт клиента в Метрику не уходят. */
function leadType(body: unknown): string {
  try {
    const type = JSON.parse(String(body)).type;
    return typeof type === "string" ? type : "unknown";
  } catch {
    return "unknown";
  }
}

// Цены тарифов на всех страницах: пилюля с суммой, на /offer — карточка плана.
const PRICE = ".tier-price-pill, .offer-tier";
const priceSeen = new Set<string>();

/** Цена правда на экране. Главы колоды лежат стопкой, и спрятанная стоит на
 *  том же месте, что открытая, — поэтому смотрим ещё на главу и прозрачность. */
function priceOnScreen(el: Element) {
  if (el.closest('[data-chapter-pane][data-active="false"]')) return false;
  const r = el.getBoundingClientRect();
  if (!r.width || r.top >= window.innerHeight || r.bottom <= 0 || r.left >= window.innerWidth || r.right <= 0) return false;
  return el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true;
}

// Последняя посчитанная страница. Первую Метрика считает сама при загрузке.
let lastUrl: string | null = null;

export default function YandexMetrika() {
  const pathname = usePathname();
  const allowed = useConsent() === "yes";

  // Согласия нет — убираем cookie Метрики, оставшиеся от прошлых посещений или
  // дописанные счётчиком в момент отказа. Отказались в соседней вкладке —
  // останавливаем счётчик и здесь, без перезагрузки, чтобы не стереть начатую
  // форму. Смотрим getConsent, а не allowed: при первой отрисовке allowed
  // всегда false, и согласившийся терял бы cookie на каждой странице.
  useEffect(() => {
    if (!YM_ID || getConsent() === "yes") return;
    const w = window as unknown as Record<string, unknown> & { ym?: (id: number, method: string) => void };
    if (w.ym) {
      w[`disableYaCounter${YM_ID}`] = true;
      w.ym(Number(YM_ID), "destruct");
    }
    clearYm();
  }, [allowed]);

  // Внутри сайта страницы сменяются без перезагрузки, поэтому о каждой
  // следующей сообщаем сами. Небольшая пауза — чтобы успел смениться заголовок.
  useEffect(() => {
    const url = window.location.origin + window.location.pathname + window.location.search;
    const from = lastUrl;
    lastUrl = url;
    if (!from || from === url) return;
    setTimeout(() => trackPage(url, from), 400);
  }, [pathname]);

  // Дошли до цен: один раз за страницу. Раз в секунду, а не на прокрутку:
  // главы на компьютере листаются без неё.
  useEffect(() => {
    if (!YM_ID || !allowed || priceSeen.has(pathname)) return;
    const timer = setInterval(() => {
      if (document.hidden || !Array.from(document.querySelectorAll(PRICE)).some(priceOnScreen)) return;
      clearInterval(timer);
      priceSeen.add(pathname);
      trackGoal("price_view", pageParams());
    }, 1000);
    return () => clearInterval(timer);
  }, [pathname, allowed]);

  useEffect(() => {
    if (!YM_ID) return;

    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest("a,button");
      if (!el) return;
      // Главная кнопка первого экрана: раздел и язык. Считаем здесь, а не в
      // самой кнопке: GlobalLead останавливает её нажатие раньше.
      if (el.classList.contains("hero-cta")) {
        trackGoal("hero_cta", { section: el.getAttribute("data-section"), lang: document.documentElement.lang });
        return;
      }
      const href = el.getAttribute("href") ?? "";
      const text = (el.textContent ?? "").toLowerCase();
      if (/t\.me|telegram/.test(href)) trackGoal("click_telegram");
      else if (/wa\.me|whatsapp/.test(href)) trackGoal("click_whatsapp");
      else if (href.startsWith("tel:")) trackGoal("click_phone");
      else if (href.startsWith("mailto:")) trackGoal("click_email");
      else if (text.includes("выбрать план") || text.includes("choose plan")) trackGoal("tariff_pick");
      else if (text.includes("заказать звонок") || text.includes("book a call")) trackGoal("click_call");
      else if (text.includes("заказать") || /\border\b/.test(text)) trackGoal("click_order");
    };
    document.addEventListener("click", onClick, true);

    const orig = window.fetch;
    window.fetch = async (...args) => {
      const res = await orig(...args);
      try {
        const url = typeof args[0] === "string" ? args[0] : args[0] instanceof URL ? args[0].pathname : (args[0] as Request).url;
        if (LEAD_URL.test(url)) {
          const params = { form: leadType(args[1]?.body), lang: document.documentElement.lang };
          trackGoal(res.ok ? "lead_sent" : "lead_error", params);
        } else if (res.ok && VOICE_URL.test(url)) trackGoal("voice_question");
      } catch {}
      return res;
    };

    return () => {
      document.removeEventListener("click", onClick, true);
      window.fetch = orig;
    };
  }, []);

  if (!YM_ID || !allowed) return null;
  return (
      <Script id="ym-init" strategy="afterInteractive">{`
(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return}}
k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");
ym(${Number(YM_ID)},"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true,ecommerce:false});
`}</Script>
  );
}
