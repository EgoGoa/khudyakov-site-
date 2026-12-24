"use client";

import type { CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import Container from "@/components/ui/Container";
import Appear from "@/components/ui/Appear";
import { DIRECTION_BEAT, STAGGER } from "@/lib/motion";
import SectionStage from "../SectionStage";
import SectionHead from "../SectionHead";
import BlockMedia from "../BlockMedia";
import VisiblePhoto from "../VisiblePhoto";
import { withAccent } from "../Accent";
import TeamAskCard from "@/components/home/TeamAskCard";
import { TEAM } from "@/lib/team";
import type { DirectionContent } from "../types";
import { EYEBROW } from "@/lib/typography";

// «Под чью задачу» — асимметричная раскладка: заголовок держится слева и
// стоит на месте, пока роли проходят справа лестницей.
//
// Лестница (каждая следующая карточка ниже предыдущей) — а не ровный ряд:
// ряд из трёх одинаковых карточек читается как таблица, где роли
// равнозначны и не связаны. Смещение задаёт порядок чтения сверху вниз,
// и он совпадает с порядком, в котором карточки прилетают.
export default function AudienceBlock({
  audience,
}: {
  audience: DirectionContent["audience"];
}) {
  return (
    <SectionStage className="relative py-24 sm:py-32">
      {audience.media ? <BlockMedia media={audience.media} /> : null}

      <Container>
        <div className="lg:grid lg:grid-cols-[38%_1fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHead head={audience} titleClassName="text-[2rem] sm:text-[2.6rem] lg:text-[3rem]" />
            {audience.visiblePhoto ? <VisiblePhoto photo={audience.visiblePhoto} /> : null}
            {audience.teamAsk ? (
              <div className="mt-8 max-w-sm">
                <TeamAskCard
                  compact
                  member={TEAM[audience.teamAsk.memberId]}
                  question={audience.teamAsk.question}
                  pitch={audience.teamAsk.pitch}
                  actionLabel={audience.teamAsk.actionLabel}
                  href={audience.teamAsk.href}
                />
              </div>
            ) : null}
          </div>

          <div className="mt-14 space-y-5 lg:mt-0">
            {audience.items.map((item, i) => (
              <Appear
                key={item.number}
                from="right"
                delay={DIRECTION_BEAT.content + i * STAGGER.normal}
              >
                <div
                  // Лестница задаётся переменной, а применяется только с lg
                  // (см. .audience-stair в globals.css). Инлайновый
                  // margin-left работал на всех ширинах и на телефоне просто
                  // выталкивал карточки за правый край экрана — лестницу там
                  // всё равно не видно, колонка одна.
                  className="audience-stair glass-panel group rounded-2xl p-7 transition sm:p-8"
                  style={{ "--stair": `${i * 7}%` } as CSSProperties}
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-display text-2xl leading-none text-orange">
                      {item.number}
                    </span>
                    <span className={`${EYEBROW} text-white`}>
                      {item.role}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-xl uppercase leading-tight tracking-tight text-white sm:text-[1.35rem]">
                    {item.title}
                  </h3>
                  <p className="mt-4 max-w-[38em] text-[calc(15*var(--s))] leading-relaxed text-white">
                    {withAccent(item.text, item.accent)}
                  </p>

                  <Link
                    href={item.href}
                    className="mt-7 inline-flex items-center gap-2 font-display text-[calc(11*var(--s))] uppercase tracking-[0.15em] text-white transition group-hover:text-orange"
                  >
                    {item.linkLabel}
                    <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                      →
                    </span>
                  </Link>
                </div>
              </Appear>
            ))}
          </div>
        </div>
      </Container>
    </SectionStage>
  );
}
