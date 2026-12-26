"use client";

import { AnimatePresence, motion } from "framer-motion";
import { tr } from "@/i18n/tr";
import type { HeroOffer } from "@/components/home/heroOffers";

// Заголовок первого экрана: у каждого раздела свой и постоянный (Егор,
// 2026-12-26). Раньше здесь по кругу шли названия услуг, и все четыре
// раздела открывались одной и той же фразой. Тексты — в heroOffers.ts.
//
// Смена — простое затухание, без clip-path: рядом с background-clip:text он
// в Chromium временами рисовал тёмную плашку за буквами.

function splitAccent(offer: HeroOffer): [string, string, string] {
  // На английской версии ищем акцент в уже переведённом заголовке.
  const title = tr(offer.title);
  for (const word of [offer.accent, offer.accentEn]) {
    const at = title.indexOf(word);
    if (at >= 0) return [title.slice(0, at), word, title.slice(at + word.length)];
  }
  return [title, "", ""];
}

export default function HeroHeadline({ offer }: { offer: HeroOffer }) {
  const [before, accent, after] = splitAccent(offer);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={offer.title}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="block text-white"
        style={{ letterSpacing: "-0.025em", fontWeight: 400 }}
      >
        {before}
        {accent && (
          <span
            className="hero-neon-word"
            style={{
              backgroundImage: `linear-gradient(90deg, ${offer.from} 0%, ${offer.to} 100%)`,
              textShadow: "none",
              WebkitBoxDecorationBreak: "clone",
              boxDecorationBreak: "clone",
            }}
          >
            {accent}
          </span>
        )}
        {after}
      </motion.span>
    </AnimatePresence>
  );
}
