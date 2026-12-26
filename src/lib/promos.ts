import type { PromoDetail } from "@/components/home/PromoCard";

// Все акции сайта одним списком (Егор, 2026-10-03): страницы услуг берут
// отсюда данные своих окошек (PromoCard), а шапка главной — всю ленту
// (HeroPromoStack). Названия месяца на плашке нет, чтобы тексты не устаревали.
//
// Правило цен (2026-12-24): зачёркнутая цена = цена тарифа с тем же составом
// на странице услуги (src/lib/service-content.ts, direction/content/*). Нет
// такого тарифа — oldPrice не ставим: скидка не показывается, а плашка
// меняется с «Акция месяца» на «Пакет месяца».

export type PromoSection = "content" | "ai" | "sites" | "smm";

export type Promo = {
  id: string;
  section: PromoSection;
  title: string;
  subtitle: string;
  short?: string;
  details?: PromoDetail[];
  price: string;
  /** Цена тарифа с тем же составом. Нет такого тарифа — не заполнять. */
  oldPrice?: string;
  image: string;
  imageAlign?: string;
  video?: string;
  href: string;
  leadPrefill: { format: string; wishes: string };
};

/** «Акция» — только там, где есть настоящая скидка от тарифа. */
export function badgeOf(p: Pick<Promo, "price" | "oldPrice">): string {
  return discountOf(p.price, p.oldPrice) > 0 ? "Акция месяца" : "Пакет месяца";
}

export const PROMOS: Promo[] = [
  {
    id: "ai-video",
    section: "content",
    title: "AI-видеоконтент",
    subtitle: "Что входит — 10 секунд, которые работают на заявки:",
    short: "AI Reels со сценарием, зацепом в первую секунду и призывом в финале",
    details: [
      { lead: "AI Reels", rest: "на актуальных моделях генерации" },
      { lead: "Сценарий + маркетинг", rest: "внутри ролика, не просто красивый кадр" },
      { lead: "Зацеп в 1-ю секунду", rest: "и удержание до конца" },
      { lead: "Призыв в финале", rest: "— понятное действие" },
    ],
    price: "6 500 ₽",
    image: "/images/works/aishowreel.jpg",
    video: "/video/works/aishowreel.mp4",
    href: "/content/ai-video",
    leadPrefill: { format: "AI-видео", wishes: "Пакет месяца — 10-секундный ролик за 6 500 ₽" },
  },
  {
    id: "image-video",
    section: "content",
    title: "Имиджевое видео",
    subtitle: "Что входит в акцию:",
    // Тариф «Атмосфера» на /content/image — от 45 000 ₽.
    short: "Тариф «Атмосфера»: ролик по вашему сценарию, вертикаль и горизонталь, 2 круга правок",
    details: [
      "— имиджевое видео по вашему сценарию;",
      "— адаптация под вертикаль и горизонталь;",
      "— 2 круга правок без доплаты;",
      "— обложки и нарезки под Reels, сразу готовые к публикации.",
    ],
    price: "42 000 ₽",
    oldPrice: "45 000 ₽",
    image: "/images/service-video.jpg",
    href: "/content/image",
    leadPrefill: { format: "Имиджевое видео", wishes: "Акция месяца — имиджевый ролик, тариф «Атмосфера», за 42 000 ₽ вместо 45 000 ₽" },
  },
  {
    id: "ai-chat",
    section: "ai",
    title: "AI-чат для мессенджеров",
    // Тариф «Мультиканал» на /ai/chat-hub — от 45 000 ₽.
    subtitle: "До трёх каналов в одной ленте: Telegram, WhatsApp, Instagram или сайт. Ассистент обучен на вашем прайсе и FAQ.",
    price: "40 000 ₽",
    oldPrice: "45 000 ₽",
    image: "/images/stock/devs-night.webp",
    href: "/ai/chat-hub",
    leadPrefill: { format: "AI-чат для мессенджеров", wishes: "Акция месяца — тариф «Мультиканал» за 40 000 ₽ вместо 45 000 ₽" },
  },
  {
    id: "ai-generation",
    section: "ai",
    title: "AI-генерация видео и фото",
    // «Ролик» на /ai/video (от 49 000 ₽) + «Партия» на /ai/content (от 22 000 ₽) = 71 000 ₽.
    subtitle: "Один ролик до 8 сцен с закадровым голосом и до 50 визуалов в стиле бренда, без съёмочной группы.",
    price: "60 000 ₽",
    oldPrice: "71 000 ₽",
    image: "/images/stock/hologram-laptop.webp",
    href: "/ai/video",
    leadPrefill: { format: "AI-генерация видео и фото", wishes: "Акция месяца — ролик и до 50 визуалов за 60 000 ₽ вместо 71 000 ₽" },
  },
  {
    id: "site-turnkey",
    section: "sites",
    title: "Сайт под ключ",
    // Тариф «Сайт под ключ» на /sites/turnkey — от 119 000 ₽.
    subtitle: "10+ страниц, каталог и техническое SEO. Заявки с сайта сами приходят в CRM.",
    price: "96 000 ₽",
    oldPrice: "119 000 ₽",
    image: "/images/stock/desk-aerial.webp",
    href: "/sites/turnkey",
    leadPrefill: { format: "Сайт под ключ", wishes: "Акция месяца — сайт под ключ за 96 000 ₽ вместо 119 000 ₽" },
  },
  {
    id: "landing",
    section: "sites",
    title: "Лендинг под продукт",
    subtitle: "Одна страница с анализом рынка и дизайн-системой бренда. 2–3 концепции — бесплатно, до оплаты.",
    price: "48 000 ₽",
    image: "/images/stock/design-tablet.webp",
    href: "/sites/landing",
    leadPrefill: { format: "Лендинг", wishes: "Пакет месяца — лендинг за 48 000 ₽" },
  },
  {
    id: "smm-shooting",
    section: "smm",
    title: "Съёмка и монтаж контента",
    subtitle: "3–5 Reels в месяц под ключ: съёмка с профессиональными камерой, светом и звуком, полный монтаж. Помогаем с продвижением.",
    price: "36 000 ₽/мес",
    image: "/images/blocks/stock-clapper.jpg",
    href: "/smm/reels",
    leadPrefill: { format: "Съёмка и монтаж контента", wishes: "Пакет месяца — съёмка и монтаж 3–5 Reels за 36 000 ₽/мес" },
  },
  {
    id: "community",
    section: "smm",
    title: "Комьюнити-менеджмент",
    subtitle: "Директ и комментарии от лица бренда в двух соцсетях. По будням с 10:00 до 19:00, ответ в течение двух часов.",
    price: "36 000 ₽/мес",
    image: "/images/stock/smm-collage-phone.webp",
    href: "/smm/pricing",
    leadPrefill: { format: "Комьюнити-менеджмент", wishes: "Пакет месяца — комьюнити-менеджмент за 36 000 ₽/мес" },
  },
];

/** Скидка в процентах из строк цен («96 000 ₽», «119 000 ₽») — 0, если не посчитать. */
export function discountOf(price: string, oldPrice?: string): number {
  if (!oldPrice) return 0;
  const toNum = (v: string) => Number(v.replace(/\D/g, ""));
  const off = toNum(oldPrice) ? Math.round((1 - toNum(price) / toNum(oldPrice)) * 100) : 0;
  return off > 0 ? off : 0;
}

/** Пропсы PromoCard для акции по id: `<PromoCard {...promo("landing")} />`. */
export function promo(id: string) {
  const p = PROMOS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown promo: ${id}`);
  const { id: _id, section: _section, ...props } = p;
  void _id;
  void _section;
  return { ...props, badge: badgeOf(p) };
}
