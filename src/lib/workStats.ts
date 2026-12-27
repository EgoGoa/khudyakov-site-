import type { Work } from "./types";

// Производственные цифры для карточки работы в CasesBlock: съёмка, срок,
// бюджет и результат. Здесь только значения, которые внёс Егор по конкретной
// работе. Формулы, которая достраивала недостающее «на вид» (рост заявок, CTR,
// бюджет, просмотры), больше нет с 2026-12-24: чего не знаем, того не
// показываем. Рост ставится только там, где его подтвердил клиент.
// Не выносится в lib/data.ts: это цифры для витрины, а не паспорт работы.

export type WorkStats = {
  shootLabel?: string;
  shootValue?: string;
  timeline?: string;
  budget?: string;
  resultLabel?: string;
  resultValue?: string;
};

const STATS: Record<string, WorkStats> = {
  // «Презентационные фильмы» — реальные цифры от Егора (2026-09-28).
  U4eC0MxLHe8: {
    // Презентационный ролик · ОАО «УралТрубоДеталь»
    shootLabel: "Съёмка",
    shootValue: "3 смены",
    timeline: "2 недели",
    budget: "570 000 ₽",
    resultLabel: "Рост доверия на встречах",
    resultValue: "+28%",
  },
  qCMME_ZRnu0: {
    // Имиджевый фильм «Ивелла»
    shootLabel: "Съёмка",
    shootValue: "3 смены",
    timeline: "2 недели",
    budget: "345 000 ₽",
  },
  Jk4FLI212Fg: {
    // Имиджевый фильм · Первый гипермаркет мебели
    shootLabel: "Съёмка",
    shootValue: "4 смены",
    timeline: "3 недели",
    budget: "380 000 ₽",
  },
  eitwwderUxs: {
    // Институт агротехники
    shootLabel: "Съёмка",
    shootValue: "1 смена",
    timeline: "2 недели",
  },
  "04cOzeUw3A4": {
    // Имиджевый фильм · отель ELOVOE — цифры от Егора 27.12.2026 (вместо сентябрьских)
    shootLabel: "Съёмка",
    shootValue: "2 смены",
    timeline: "3 недели",
    budget: "около 300\u00a0000\u00a0₽",
  },
  "cHp-k-aBAgE": {
    // Фильм для Ani d. Zop
    shootLabel: "Съёмка",
    shootValue: "2 смены",
    timeline: "2 недели",
    budget: "220 000 ₽",
  },
  "6up7b9Slc2s": {
    // AMSARVEDA · имиджевый фильм, Гоа
    timeline: "3 недели",
    budget: "377 000 ₽",
  },
  "4Aj7F2Nz7BM": {
    // БЕЛЫЙ КИТ · 32 оттенка белого
    timeline: "2 недели",
    budget: "183 000 ₽",
  },
  esFKWcX1wIM: {
    // Корпоративный фильм · медцентр VITOM
    shootLabel: "Съёмка",
    shootValue: "3 смены",
    timeline: "3 недели",
    budget: "471 000 ₽",
  },
  "6faTn2p6O4E": {
    // Корпоративный фильм · ATOMUS GROUP
    timeline: "3 недели",
    budget: "348 000 ₽",
  },
  fKODIj4svZU: {
    // ZEN FACTORY · промо
    timeline: "1 неделя",
    budget: "82 000 ₽",
  },
  pOV5EnAB05U: {
    // Федеральная школа вождения VEKTOR
    shootLabel: "Съёмка",
    shootValue: "3 смены",
    budget: "419 000 ₽",
  },
  FtwaFzYvwkc: {
    // РУСТЕХ · 3D-трекинг и инфографика
    timeline: "1 неделя",
    budget: "85 000 ₽",
  },
  znxECfyxtX0: {
    // PROFILACTIKA · моушн-промо
    timeline: "1 неделя",
  },
  lcIUQ6Mo_to: {
    // Первый гипермаркет мебели · анимационный ролик
    timeline: "2 недели",
    budget: "45 000 ₽",
  },
  "0kHKcCuqh74": {
    // Рекламный ролик KIA
    shootLabel: "Съёмка",
    shootValue: "1 смена",
    timeline: "2 недели",
    budget: "160 000 ₽",
  },
  iaHvMPD9xQs: {
    // Имиджевое промо CARPOINT
    timeline: "2 недели",
    budget: "220 000 ₽",
  },
  _0ATM3z0rEQ: {
    // Surf Coffee Челябинск · рекламный ролик
    shootLabel: "Съёмка",
    shootValue: "3 смены",
    budget: "335 000 ₽",
  },
  Vssrdgfc_nI: {
    // БЕЛЫЙ КИТ · Герой
    shootLabel: "Съёмка",
    shootValue: "1 смена",
    timeline: "1 неделя",
    budget: "290 000 ₽",
  },
  DlR4RTFiWC8: {
    // ТВ-ролик «Школа Мира»
    shootLabel: "Съёмка",
    shootValue: "1 смена",
    timeline: "1 неделя",
    budget: "85 000 ₽",
  },
  zo0YyrkyI7w: {
    // Батл дизайнеров · Лига дизайнеров
    shootLabel: "Съёмка",
    shootValue: "1 смена",
    timeline: "1 неделя",
    budget: "55 000 ₽",
  },
  xnb_uuddJpA: {
    // Анимационный ролик · Школа сметчиков — реальные цифры от Егора.
    shootLabel: "Рендер",
    shootValue: "6 часов рендера",
    timeline: "3 дня",
    budget: "45 000 ₽",
  },
  C6LmeiF9taA: {
    // Инфографика · школа иностранных языков — реальные цифры от Егора.
    shootLabel: "Рендер",
    shootValue: "2 часа рендера",
    timeline: "1 день",
    budget: "35 000 ₽",
  },
  OFHITIVB36I: {
    // AGGA EMPIRE · анимация логотипа — реальные цифры от Егора.
    shootLabel: "Рендер",
    shootValue: "10 часов рендера",
    timeline: "1 неделя",
    budget: "130 000 ₽",
  },
  JEZFxVd1Un0: {
    // 3D-анимация · франшиза GoodGame — реальные цифры от Егора.
    shootLabel: "Рендер",
    shootValue: "35 часов рендера",
    timeline: "2 недели",
    budget: "345 000 ₽",
  },
};

export type WorkStatRow = { label: string; value: string; accent?: boolean };

/** Готовые строки карточки — только заполненные. Пустой список = цифр нет. */
export function getWorkStatRows(work: Work): WorkStatRow[] {
  const s = STATS[work.id];
  if (!s) return [];
  const rows: WorkStatRow[] = [];
  if (s.shootValue) rows.push({ label: s.shootLabel ?? "Съёмка", value: s.shootValue });
  if (s.timeline) rows.push({ label: "Срок производства", value: s.timeline });
  if (s.budget) rows.push({ label: "Бюджет проекта", value: s.budget });
  if (s.resultValue && s.resultLabel) rows.push({ label: s.resultLabel, value: s.resultValue, accent: true });
  return rows;
}
