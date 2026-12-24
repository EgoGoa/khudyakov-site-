// Одна точка заявок на весь сайт (Егор, 2026-10-03): любая кнопка
// «Обсудить проект» открывает окно выбора (LeadModal) — бриф, звонок,
// консультация, Телеграм, подбор за час.
export const OPEN_LEAD_EVENT = "hdkv:open-lead";

export function openLead(briefHref?: string, screen?: "choice" | "call") {
  window.dispatchEvent(new CustomEvent(OPEN_LEAD_EVENT, { detail: { briefHref, screen } }));
}

// Ссылка «позвонить» на компьютере никуда не ведёт — открываем форму звонка.
// На телефоне остаётся обычный набор номера.
export function callOrForm(e: { preventDefault: () => void }) {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  e.preventDefault();
  openLead(undefined, "call");
}

/** Похоже ли на телефон: от 10 цифр (Россия, Вьетнам и другие страны). */
export function validPhone(value: string) {
  const digits = value.replace(/\D/g, "").length;
  return digits >= 10 && digits <= 15;
}

/** Контакт, по которому можно ответить: телефон, ник в Telegram или почта. */
export function validContact(value: string) {
  const v = value.trim();
  return (
    validPhone(v) ||
    /^(@|(https?:\/\/)?t\.me\/)?[A-Za-z][A-Za-z0-9_]{3,31}$/.test(v) ||
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
  );
}

export const CONTACT_HINT = "Проверьте контакт: нужен полный номер или ник в Telegram.";
