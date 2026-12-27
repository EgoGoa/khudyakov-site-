"use client";

import Appear from "@/components/ui/Appear";
import { DIRECTION_BEAT } from "@/lib/motion";
import { CHAPTER_INTRO, EYEBROW } from "@/lib/typography";
import Typewriter from "./Typewriter";
import { useFitHeading } from "@/lib/use-fit-heading";
import { MEDIA_TEXT } from "./BlockMedia";
import type { DirectionSectionHead } from "./types";
import { trIn } from "@/i18n/tr";

// Шапка блока: надзаголовок, заголовок, подзаголовок.
//
// Порядок появления — общесайтовый: сначала надзаголовок («где я»), через
// DIRECTION_BEAT.title заголовок («что это»), через DIRECTION_BEAT.intro поясняющая строка. Ни
// один блок не выезжает целиком: это ровно та хореография, что на /content,
// /ai, /sites и /smm, просто триггером служит попадание в экран.
//
// `align` меняет не только выравнивание текста, но и то, с какой стороны
// прилетают элементы: заголовок справа влетает справа. Иначе движение
// спорит с композицией.

const ALIGN_CLASS: Record<string, string> = {
  left: "text-left",
  center: "mx-auto max-w-4xl text-center",
  right: "ml-auto max-w-3xl text-right",
  sticky: "text-left",
};

export default function SectionHead({
  head,
  typed,
  titleClassName = "",
}: {
  head: DirectionSectionHead;
  /** Строка, которая печатается вместо обычного появления заголовка. */
  typed?: string;
  titleClassName?: string;
}) {
  const titleRef = useFitHeading<HTMLHeadingElement>();
  const align = head.align ?? "left";
  const from = align === "right" ? "right" : align === "center" ? "up" : "left";

  // «Окошко» под шапкой — по прямой просьбе Егора для чётких (неразмытых)
  // кадров: «нужно либо блоки выделять, либо делать для них какие-то
  // окошки, чтобы текст не сливался». Карточки внутри блоков уже лежат на
  // стекле; без этого окна голым над фотографией оставался только
  // заголовок с подзаголовком — как раз он и сливался.
  //
  // Окно не растягивается на всю колонку (`inline-block`): широкая плашка
  // читалась бы как ещё одна секция и закрывала бы кадр целиком, а Егор
  // просил обратного — чтобы фон оставался виден вокруг текста.
  const panel = head.media?.panel;
  const panelClass = panel
    ? `glass-panel rounded-3xl px-6 py-7 sm:px-9 sm:py-9 ${
        align === "left" || align === "sticky" ? "max-w-2xl" : ""
      }`
    : "";

  return (
    // Тень носит вся шапка, а не только блоки с кадром: над ровным фоном
    // она невидима, а над видео держит контраст без притушивания картинки.
    //
    // Выравнивание живёт на внешнем контейнере, а стекло — на внутреннем:
    // `mx-auto` из центрированной раскладки не центрирует сам себя, если
    // на том же узле висит фон окна.
    <div className={`${ALIGN_CLASS[align]} ${MEDIA_TEXT} ${panelClass}`}>
      <Appear from={from} delay={DIRECTION_BEAT.eyebrow}>
        <span
          className={`${EYEBROW} flex items-center gap-2 text-rec ${
            align === "center" ? "justify-center" : align === "right" ? "justify-end" : ""
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-rec" />
          {/* «Производство» здесь — этап работы (Production), а в брифе то же
              слово — отрасль (Manufacturing). */}
          {trIn("этап", head.eyebrow)}
        </span>
      </Appear>

      <Appear from={from} delay={DIRECTION_BEAT.title}>
        <h2
          ref={titleRef}
          className={`chapter-neon-warm mt-4 break-words font-display uppercase leading-[1.13] tracking-tight ${
            titleClassName || "text-[1.62rem] sm:text-[2.7rem] lg:text-[3.06rem]"
          }`}
        >
          {typed ? (
            <span className="relative inline-block">
              <Typewriter text={typed} />
            </span>
          ) : (
            head.title
          )}
        </h2>
      </Appear>

      {head.sub ? (
        <Appear from="up" delay={DIRECTION_BEAT.intro}>
          <p
            className={`mt-6 max-w-[30em] ${CHAPTER_INTRO} ${
              align === "center" ? "mx-auto" : align === "right" ? "ml-auto" : ""
            }`}
          >
            {head.sub}
          </p>
        </Appear>
      ) : null}
    </div>
  );
}
