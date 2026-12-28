"use client";

import { Link } from "@/i18n/navigation";
import { askConsent } from "@/lib/consent";
import { useLocale } from "next-intl";
import type { ReactNode } from "react";
import Container from "@/components/ui/Container";
import FlareBackground from "@/components/ui/FlareBackground";
import FooterBlog from "@/components/layout/FooterBlog";
import FooterDirections from "@/components/layout/FooterDirections";
import { EditIcon, InstagramIcon, TelegramIcon } from "@/components/ui/Icons";
import { phonesFor, VIETNAM } from "@/components/home/direction/contacts";

const navLinks = [
  { href: "/#works", label: "Работы" },
  { href: "/#services", label: "Услуги" },
  { href: "/calculator", label: "Калькулятор" },
  { href: "/brief", label: "Обсудить проект" },
  { href: "/#contact", label: "Контакты" },
];

const TELEGRAM_URL = "https://t.me/hdkv";
const EMAIL = "khudyakov.yegor@gmail.com";

const pillClass =
  "inline-flex items-center gap-2.5 rounded-full border border-paper/15 px-6 py-3 text-sm text-paper transition-all duration-300 hover:border-glow/60 hover:text-glow hover:shadow-[0_0_16px_rgba(0,210,255,0.2)]";

export default function Footer({ decor }: { decor?: ReactNode } = {}) {
  const year = new Date().getFullYear();
  const phones = phonesFor(useLocale());

  return (
    <footer id="footer" className="relative overflow-hidden bg-ink text-paper">
      {decor}
      <FlareBackground />
      {/* Opens the flare texture from solid black over the footer's own first
          128px instead of starting it at full strength against whatever sits
          above. This used to be FlareHandoff, a standalone 96/128px band that
          /ai and /sites rendered between their closing chapter and the footer
          — it carried no content, and as an empty strip of nothing between
          the last CTA and the footer it read as a gap rather than a
          transition, so it was cut. The fade itself was worth keeping: as an
          absolutely positioned overlay it costs no layout height at all.
          Ends at transparent, which lands exactly on FlareBackground's own
          default gradient starting at 0.4 — the same value the two arcs were
          pinned to across the old seam (see FlareBackground), now with no
          seam to cross. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24 sm:h-32"
        aria-hidden="true"
        style={{
          background: "linear-gradient(to bottom, rgba(11,11,16,1) 0%, rgba(11,11,16,0) 100%)",
        }}
      />
      <div className="relative">
      <FooterBlog />
      {/* CTA band — mirrors the "ready to discuss your project" strip from
          the reference, but pointed at our own real channels */}
      <div className="border-b border-paper/10">
        <Container className="pb-14 pt-8 text-center sm:pb-20 sm:pt-10">
          <h2 className="font-display text-[1.35rem] uppercase leading-tight tracking-tight text-paper sm:text-[1.688rem]">
            Готовы обсудить ваш проект
            <br className="hidden sm:block" /> в любое время
          </h2>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {/* Одна кнопка заявки (Егор, 2026-10-03): Телеграм, звонок и бриф —
                внутри окна выбора (GlobalLead). */}
            <Link href="/brief" className={pillClass}>
              <EditIcon />
              Обсудить проект
            </Link>
          </div>
        </Container>
      </div>

      <Container className="grid gap-10 py-14 sm:grid-cols-3 sm:py-16 sm:gap-x-8 lg:grid-cols-[1.1fr_1fr_1fr] lg:gap-12">
        <div className="max-w-sm">
          <div className="flex items-center gap-2 font-display text-lg uppercase text-paper">
            <span className="h-2 w-2 rounded-full brand-dot" />
            HUD<span className="brand-word">.SERVICE</span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-paper/50">
            Диджитал-сервис полного цикла: продакшн, брендинг, SMM и
            AI-контент. 8 лет на рынке, 450+ проектов, 350+ клиентов.
          </p>

          <div className="mt-8">
            {phones.map((p, i) => (
              <div key={p.href} className="mb-5">
                <div className="flex items-baseline gap-4 text-sm text-paper/60">
                  {p.label}
                  {p === VIETNAM && (
                    <a href={p.whatsapp} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 transition-colors hover:text-glow">
                      WhatsApp
                    </a>
                  )}
                </div>
                <a
                  href={p.href}
                  className={`mt-1 block whitespace-nowrap font-display text-paper transition-colors hover:text-glow ${i ? "text-lg lg:text-xl" : "text-xl lg:text-2xl"}`}
                >
                  {p.display}
                </a>
              </div>
            ))}
            <a
              href={`mailto:${EMAIL}`}
              className="mt-2 block break-words text-sm text-paper/50 transition-colors hover:text-glow"
            >
              {EMAIL}
            </a>
          </div>
        </div>

        <div>
          <div className="font-display text-xs uppercase tracking-[0.2em] text-paper/40">
            Навигация
          </div>
          <ul className="mt-4 space-y-3 text-sm">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link className="text-paper/60 transition-colors hover:text-glow" href={link.href}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <FooterDirections />
      </Container>

      <Container className="pb-10">
        <div className="flex flex-wrap gap-3">
          <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className={pillClass}>
            <TelegramIcon />
            Telegram
          </a>
          <a
            href="https://instagram.com/hud.service"
            target="_blank"
            rel="noopener noreferrer"
            className={pillClass}
          >
            <InstagramIcon />
            Instagram*
          </a>
          <span className="inline-flex items-center gap-2.5 rounded-full border border-paper/15 px-6 py-3 text-sm text-paper/60">
            <span className="font-serif text-base italic">Bē</span>
            Behance
          </span>
        </div>
        <p className="mt-4 max-w-2xl text-xs leading-relaxed text-paper/30">
          *Instagram принадлежит компании Meta Platforms Inc., деятельность
          которой признана экстремистской и запрещена на территории РФ.
        </p>
      </Container>

      <Container className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-paper/10 py-6">
        <p className="font-display text-xs text-paper/30">
          © {year} HUD.SERVICE. Все права защищены.
        </p>
        <div className="flex flex-wrap gap-x-6 text-xs text-paper/60">
          <Link href="/privacy" className="py-2 underline underline-offset-4 transition-colors hover:text-paper">
            Политика
          </Link>
          <button type="button" onClick={askConsent} className="py-2 underline underline-offset-4 transition-colors hover:text-paper">
            Настройки cookie
          </button>
        </div>
      </Container>
      </div>
    </footer>
  );
}
