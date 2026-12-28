"use client";

import { Link } from "@/i18n/navigation";
import { setConsent, useConsentAsk } from "@/lib/consent";

// Окно согласия на статистику. «Принять» и «Отклонить» одинаковые: выбор не
// подталкиваем. Место и слои — .cookie-bar в globals.css: над нижним островом
// на телефоне и планшете, справа от него на компьютере, после заставки.
export default function CookieConsent() {
  const ask = useConsentAsk();
  if (!ask) return null;
  return (
    <section className="cookie-bar" data-asked={ask === "asked" ? "" : undefined} aria-label="Настройки cookie">
      <p>
        Можно включить cookie и Яндекс Метрику? Она записывает клики и прокрутку, а мы видим, что улучшить.{" "}
        <Link href="/privacy">Подробнее</Link>
      </p>
      <div>
        <button type="button" onClick={() => setConsent("yes")}>Принять</button>
        <button type="button" onClick={() => setConsent("no")}>Отклонить</button>
      </div>
    </section>
  );
}
