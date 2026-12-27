import { Link } from "@/i18n/navigation";

// /brief и /calculator без услуги: выбор из четырёх, готовый в HTML и рабочий
// без скриптов. Кнопки сайта ведут сразу на нужную услугу (serviceHref,
// GlobalLead), сюда попадают по старым и внешним ссылкам.
const SERVICES = [
  { id: "content", title: "Видео и контент", text: "Реклама, имиджевые фильмы, 3D и моушн" },
  { id: "sites", title: "Сайты", text: "Лендинги, сайты под ключ, редизайн" },
  { id: "smm", title: "Соцсети", text: "Съёмка, Reels, ведение и реклама" },
  { id: "ai", title: "AI-решения", text: "Агенты, ассистенты и автоматизация" },
];

export default function ServiceRedirect({ base }: { base: "brief" | "calculator" }) {
  return (
    <section className="mx-auto w-full max-w-3xl px-4 pb-40 pt-36 text-white sm:px-6 sm:pt-44">
      <h1 className="font-display text-[1.6rem] uppercase leading-[1.1] sm:text-4xl">
        {base === "calculator" ? "Что будем считать?" : "О чём ваш проект?"}
      </h1>
      <p className="mt-4 text-base text-white/80">
        {base === "calculator" ? "Выберите услугу, откроется её калькулятор." : "Выберите услугу, откроется короткий бриф."}
      </p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {SERVICES.map((s) => (
          <Link
            key={s.id}
            href={`/${base}/${s.id}`}
            data-lead-direct
            className="rounded-2xl bg-[color:var(--flat-card-bg)] p-5 transition-colors [border:var(--flat-card-border)] hover:border-white/45"
          >
            <span className="block font-display text-base uppercase">{s.title}</span>
            <span className="mt-2 block text-sm text-white/75">{s.text}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
