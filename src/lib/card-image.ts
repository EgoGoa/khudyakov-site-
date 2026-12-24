import small from "./card-images.json";

const SMALL = new Set<string>(small);

/** Уменьшенная копия картинки для карточки, если она есть (scripts/gen-card-images.mjs). */
export function cardImage(src: string): string;
export function cardImage(src: string | undefined): string | undefined;
export function cardImage(src: string | undefined) {
  if (!src?.startsWith("/images/")) return src;
  const rel = src.slice("/images/".length);
  return SMALL.has(rel) ? `/images/sm/${rel}.webp` : src;
}
