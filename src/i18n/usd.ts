// Цены на английской версии — в долларах (Егор, 2026-12-24). Источник один:
// рублёвые цены в коде. Пересчёт идёт на выводе английского текста
// (src/i18n/jsx/core.ts), поэтому новая цена в рублях сама станет долларовой.
//
// Округление всегда вверх, до ровной суммы. Курс меняется здесь, руками:
// цены на сайте не должны прыгать каждый день.

/** Рублей за доллар: курс ЦБ РФ на 24.12.2026 — 82,3316. */
export const RUB_PER_USD = 82.33;

function stepFor(raw: number): number {
  if (raw < 50) return 1;
  if (raw < 200) return 10;
  if (raw < 1_000) return 25;
  if (raw < 5_000) return 50;
  if (raw < 20_000) return 100;
  return 500;
}

export function usd(rub: number): number {
  const raw = rub / RUB_PER_USD;
  const step = stepFor(raw);
  return Math.ceil(raw / step) * step;
}

const UNIT: Record<string, number> = { K: 1e3, M: 1e6, B: 1e9 };
const fmt = (n: number) => "$" + n.toLocaleString("en-US");
const val = (n: string, k?: string) => Number(n.replace(/,/g, "")) * (k ? UNIT[k] : 1);

// «₽150K–350K», «₽75,000 – ₽255,000», «₽800K», «₽1M+»
const RANGE = /₽\s?(\d+(?:,\d{3})*(?:\.\d+)?)([KMB])?(\s?[–-]\s?)₽?(\d+(?:,\d{3})*(?:\.\d+)?)([KMB])?/g;
const ONE = /₽\s?(\d+(?:,\d{3})*(?:\.\d+)?)([KMB])?/g;

/** «from ₽45K/mo» → «from $550/mo»: все рублёвые суммы английской строки. */
export function rubToUsd(s: string): string {
  if (!s.includes("₽")) return s;
  return s
    .replace(
      RANGE,
      (_, a: string, ka: string | undefined, dash: string, b: string, kb: string | undefined) =>
        fmt(usd(val(a, ka ?? kb))) + dash + fmt(usd(val(b, kb))),
    )
    .replace(ONE, (_, n: string, k?: string) => fmt(usd(val(n, k))))
    .replace(/₽/g, "$");
}
