// Разборы работ: страницы /works/<slug> (Егор, 2026-12-26: «работы должны
// продавать, а не только нравиться»). Новый кейс = новая запись здесь, адрес,
// карта сайта и английская версия появятся сами.
//
// Только факты: из портфолио, из самого фильма и от Егора. Блок `result`
// («Что получил клиент») заполняется словами клиента или Егора — пока фактов
// нет, поле не ставим, и блока на странице нет.
export type CaseStep = { title: string; text: string; image: string };

export type CaseStory = {
  slug: string;
  /** id работы в worksByCategory.content (она же YouTube). */
  workId: string;
  sphere: string;
  title: string;
  lead: string;
  facts: { value: string; label: string }[];
  poster: string;
  task: string;
  idea: string;
  ideaImage: string;
  steps: CaseStep[];
  result?: string[];
  description: string;
};

export const CASES: CaseStory[] = [
  {
    slug: "turbina",
    workId: "o4BJlevuewU",
    sphere: "Промышленность и B2B",
    title: "55 лет завода за 6 минут",
    lead: "Презентационный фильм для СКБ «Турбина» из Челябинска. Завод создаёт газотурбинные энергоагрегаты малой мощности.",
    facts: [
      { value: "3 недели", label: "Срок производства" },
      { value: "1 600 000 ₽", label: "Стоимость" },
      { value: "6:15", label: "Длительность" },
    ],
    poster: "/images/cases/turbina/film.webp",
    // Источник: текст самого фильма (субтитры YouTube).
    task: "Рассказать о заводе так, чтобы за шесть минут стало понятно, откуда он вырос, что делает сегодня и куда идёт дальше.",
    idea: "Фильм открывает вопрос: 55 лет – это много или мало? В финале он звучит снова, и зритель отвечает на него сам. Между ними путь изделия от чертежа до готовой турбины.",
    ideaImage: "/images/cases/turbina/drawing.webp",
    steps: [
      {
        title: "Реальные сотрудники",
        text: "В кадре те, кто работает на заводе: инженеры и мастера за своим делом.",
        image: "/images/cases/turbina/people.webp",
      },
      {
        title: "Действующий завод",
        text: "Конструкторский отдел, металлурги, станки с ЧПУ, технический контроль: весь путь изделия в одном фильме.",
        image: "/images/cases/turbina/factory.webp",
      },
      {
        title: "Архив и 3D-графика",
        text: "Архив ведёт историю с 1962 года, графика дополняет съёмку в цехах.",
        image: "/images/cases/turbina/model.webp",
      },
    ],
    description: "Как мы сняли презентационный фильм для СКБ «Турбина»: действующий завод, реальные сотрудники, архив и 3D-графика. 3 недели производства.",
  },
];

export const caseByWork = (workId: string) => CASES.find((c) => c.workId === workId);
