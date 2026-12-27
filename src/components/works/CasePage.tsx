import { Link } from "@/i18n/navigation";
import Container from "@/components/ui/Container";
import DirectionBackdrop from "@/components/home/direction/DirectionBackdrop";
import CaseFilm from "@/components/works/CaseFilm";
import { ServiceProvider } from "@/lib/service-context";
import type { CaseStory } from "@/lib/cases";

// Кейс-история: фильм → цифры → задача → идея → как сняли → что получил клиент.
// Весь текст в HTML сразу, без анимаций появления. Стили — .case-* в globals.css.
export default function CasePage({ story }: { story: CaseStory }) {
  return (
    <ServiceProvider forcedValue="content">
      <DirectionBackdrop from="#ff4fd8" to="#00d2ff" />
      <article className="case pb-32 pt-24 text-paper sm:pt-40 lg:pt-28">
        <Container>
          <Link href="/works" className="case-back">← Все работы</Link>
          <p className="case-eyebrow">{story.sphere}</p>
          <h1 className="case-title font-display">{story.title}</h1>
          <p className="case-lead">{story.lead}</p>

          <CaseFilm id={story.workId} poster={story.poster} title={story.title} />

          <dl className="case-facts">
            {story.facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd className="font-display">{f.value}</dd>
              </div>
            ))}
          </dl>

          <div className="case-split">
            <div>
              <h2 className="font-display">Задача</h2>
              <p>{story.task}</p>
              <h2 className="font-display">Идея</h2>
              <p>{story.idea}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={story.ideaImage} alt="" width={960} height={540} loading="lazy" />
          </div>

          <h2 className="font-display">Как сняли</h2>
          <div className="case-steps">
            {story.steps.map((s) => (
              <div key={s.title} className="case-step">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.image} alt="" width={960} height={540} loading="lazy" />
                <h3 className="font-display">{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>

          {story.result && (
            <>
              <h2 className="font-display">{story.resultTitle ?? "Что получил клиент"}</h2>
              <ul className="case-result">
                {story.result.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </>
          )}

          <div className="case-cta">
            <p className="font-display">Расскажите о своём проекте</p>
            <Link href="/brief/content" data-section="case" className="hero-cta font-display">Получить идею и смету</Link>
          </div>
        </Container>
      </article>
    </ServiceProvider>
  );
}
