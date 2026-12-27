// Контакты агентства в одном месте: их берут шапка, меню, первый экран,
// подвал, поиск, голосовой помощник и политика.
export type Phone = { label: string; display: string; href: string; whatsapp: string };

const RUSSIA: Phone = {
  label: "Россия",
  display: "+7 992 511-18-12",
  href: "tel:+79925111812",
  whatsapp: "https://wa.me/79925111812",
};
export const VIETNAM: Phone = {
  label: "Вьетнам и Азия",
  display: "+84 93 855 8761",
  href: "tel:+84938558761",
  whatsapp: "https://wa.me/84938558761",
};

/** Оба номера; первым — главный для языка страницы (Егор, 2026-12-27). */
export const phonesFor = (locale: string): Phone[] => (locale === "en" ? [VIETNAM, RUSSIA] : [RUSSIA, VIETNAM]);
/** Номер кнопок «Позвонить» и WhatsApp. */
export const mainPhone = (locale: string): Phone => phonesFor(locale)[0];
export const EMAIL = "khudyakov.yegor@gmail.com";
export const TELEGRAM_URL = "https://t.me/hdkv";
