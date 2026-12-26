"use client";

import DirectionBackdrop from "./DirectionBackdrop";
import DirectionHero from "./DirectionHero";
import { DirectionTaskProvider } from "./TaskContext";
import StatsBand from "./blocks/StatsBand";
import TaskPicker from "./blocks/TaskPicker";
import PersonaBudget from "./blocks/PersonaBudget";
import PersonaAssets from "./blocks/PersonaAssets";
import AudienceBlock from "./blocks/AudienceBlock";
import CasesBlock from "./blocks/CasesBlock";
import TechBlock from "./blocks/TechBlock";
import PricingBlock from "./blocks/PricingBlock";
import WhyBlock from "./blocks/WhyBlock";
import ProcessBlock from "./blocks/ProcessBlock";
import FaqBlock from "./blocks/FaqBlock";
import CloseBlock from "./blocks/CloseBlock";
import SceneBreak from "./blocks/SceneBreak";
import InfoWindow from "./blocks/InfoWindow";
import type { DirectionContent, SceneBreakSlot } from "./types";
import { usePathname } from "@/i18n/navigation";
import { briefHrefForRoute } from "@/features/brief/registry";

// Страница направления внутри /content — одна на все направления.
//
// Механика взята с ruvision.ru, фирстиль наш. Ключевые решения, о которых
// стоит помнить при правках:
//
// 1. Между блоками нет разделительных линий. Границу держат воздух и смена
//    раскладки: заголовок то слева и липкий, то по центру, то справа. Егор
//    убрал линии как «съедающие лёгкость», и вернуть их — значит вернуть
//    ощущение ленты одинаковых секций.
// 2. Ни один блок не появляется целиком. Внутри каждого работает общая
//    хореография BEAT: надзаголовок → заголовок → поясняющая строка →
//    содержание → действие. Триггером служит попадание блока в экран (см.
//    SectionStage), а сами анимации — те же <Appear>, что на /content, /ai,
//    /sites и /smm.
// 3. Ровно один печатающийся элемент на страницу — заголовок процесса
//    (заголовок первого экрана виден сразу, без печати). Курсор в нескольких местах читается как шум.
// 4. Фон есть у КАЖДОГО блока: длинный отрывок нашей работы или стоковый
//    кадр, сильно притушенные. Блоков без фона больше нет — пустая секция
//    читалась как широкая чёрная полоса между картинками, и Егор просил их
//    убрать. Ритм держится не пустотой, а чередованием: содержательные
//    блоки идут на работах, «бумажные» (смета, процесс, FAQ) — на стоке.
//    Соседние фоны перекрываются и растворяются друг в друге (см.
//    BlockMedia), поэтому стыка между блоками не видно вообще.
// 5. Персонализация разнесена по странице тремя шагами: задача вверху,
//    бюджет со сроком вплотную перед сметой, материалы клиента перед
//    финалом. Каждый шаг спрашивает НОВОЕ — три одинаковых вопроса читались
//    бы как три формы заявки подряд. Ответы живут в одном контексте (см.
//    TaskContext), на них реагируют смета, кейсы, срок и финал, а в конце из
//    них собирается готовое сообщение для Telegram.
//
// Обёртка .content-warm-headings переводит все .kw на странице в
// магента→оранжевый — родной градиент /content (см. globals.css).
// Страницы AI-инструментов (/ai/[tool]) используют ту же вёрстку, но
// передают сюда .ai-cool-headings и получают лайм→изумруд — акцент /ai.
// Класс приходит пропом, а не выводится из slug: это единственное, чем
// страница инструмента отличается от страницы направления на уровне
// раскладки.
export default function DirectionPage({
  content,
  headingClass = "content-warm-headings",
}: {
  content: DirectionContent;
  headingClass?: string;
}) {
  const briefHref = briefHrefForRoute(usePathname() ?? "");
  const breaks = content.sceneBreaks ?? [];
  // Два вида окошек между главами из разных сессий: перебивки (SceneBreak,
  // у страниц инструментов AI/сайтов/SMM — content.sceneBreaks) и живые
  // окошки с инфографикой (InfoWindow, у направлений /content). Чтобы они не
  // задваивались, InfoWindow ставится только там, где своих перебивок нет.
  const useInfo = breaks.length === 0;
  const after = (slot: SceneBreakSlot) => {
    const i = breaks.findIndex((b) => b.after === slot);
    return i === -1 ? null : <SceneBreak slug={content.slug} index={i} total={breaks.length} spec={breaks[i]} backdrop={content.backdrop} />;
  };

  return (
    <DirectionTaskProvider tasks={content.tasks} title={content.hero.eyebrow}>
      {/* overflow-x: clip, а не hidden.
        
          Элементы въезжают через <Appear> со сдвигом по X на ±44px, и на
          время входа этот сдвиг распирал страницу горизонтальным скроллом —
          на мобильном запаса по ширине нет. clip срезает вылет и при этом,
          в отличие от hidden, не создаёт скролл-контейнер, поэтому липкие
          заголовки блоков (lg:sticky в «под чью задачу», sticky в FAQ)
          продолжают работать. */}
      <div className={`${headingClass} relative [overflow-x:clip]`} data-tight-top="">
        <DirectionBackdrop from={content.backdrop.from} to={content.backdrop.to} />

        <DirectionHero hero={content.hero} slug={content.slug} />
        <StatsBand stats={content.stats} media={content.statsMedia} />
        <TaskPicker
          prompt={content.taskPrompt}
          note={content.taskNote}
          media={content.taskMedia}
          taskSuggested={content.taskSuggested}
          assistantContext={content.hero.eyebrow}
          pageLabel={content.hero.eyebrow}
        />
        {after("task")}
        {/* Четыре развёрнутых окошка с живой инфографикой, вручную
            расставленные между главами — см. InfoWindow.tsx. Каждое
            стартует со своего тезиса из шести (directionDeep) и дальше само
            переключается на следующий. Не рендерятся вовсе, если для
            направления нет записи в spotlightDirections.ts (directionDeep
            вернёт null). */}
                {useInfo && (
          <InfoWindow
            slug={content.slug}
            start={0}
            accent={content.backdrop}
            side="left"
            ctaHref={content.hero.teamAsk?.href ?? briefHref}
          />
        )}
        <AudienceBlock audience={content.audience} />
        {after("audience")}
        {useInfo && (
          <InfoWindow
            slug={content.slug}
            start={1}
            accent={content.backdrop}
            side="right"
            ctaHref={content.audience.teamAsk?.href ?? briefHref}
          />
        )}
        {/* Кейсы или технический разбор — одно место в странице, два
            разных наполнения. У направлений /content есть снятые работы, у
            AI-инструментов их пока нет, и вместо заглушек там стоит
            спецификация инструмента. */}
        {content.cases ? <CasesBlock cases={content.cases} /> : null}
        {content.tech ? <TechBlock tech={content.tech} /> : null}
        {after("cases")}
        {useInfo && (
          <InfoWindow
            slug={content.slug}
            start={2}
            accent={content.backdrop}
            side="left"
            ctaHref={content.cases?.teamAsk?.href ?? briefHref}
          />
        )}
        <PersonaBudget media={content.budgetMedia} />
        {after("budget")}
        <PricingBlock pricing={content.pricing} headingClass={headingClass} />
        {after("pricing")}
        {content.why ? <WhyBlock why={content.why} /> : null}
        {after("why")}
        <ProcessBlock process={content.process} />
        {after("process")}
        {useInfo && (
          <InfoWindow
            slug={content.slug}
            start={3}
            accent={content.backdrop}
            side="right"
            ctaHref={content.process.teamAsk?.href ?? briefHref}
            ctaLabel="Получить смету"
          />
        )}
        <FaqBlock faq={content.faq} />
        {after("faq")}
        <PersonaAssets media={content.assetsMedia} />
        {after("assets")}
        <CloseBlock close={content.close} />
      </div>
    </DirectionTaskProvider>
  );
}
