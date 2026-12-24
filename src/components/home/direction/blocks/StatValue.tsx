import type { CSSProperties } from "react";

/** Крупное значение в полосе цифр. Кегль берётся из className (`--stat`), но
 *  не больше, чем вмещает самое длинное слово: иначе «Еженедельно» или
 *  «Секунды» ломались посреди слова на узкой колонке. */
export default function StatValue({ value, className }: { value: string; className: string }) {
  const longest = Math.max(...value.split(/\s+/).map((w) => w.length));
  const fit = (100 / (longest * 1.12)).toFixed(2);
  return (
    <div className="[container-type:inline-size]">
      <div
        className={`font-display uppercase leading-none text-white ${className}`}
        style={{ fontSize: `min(var(--stat), ${fit}cqi)` } as CSSProperties}
      >
        {value}
      </div>
    </div>
  );
}
