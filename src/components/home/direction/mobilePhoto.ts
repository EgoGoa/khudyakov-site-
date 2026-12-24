// Горизонтальная точка интереса в исходном кадре. Высота мобильного
// кадра ограничена его шириной, даже когда текст секции занимает несколько экранов.
const focus: Record<string, number> = {
  "presentation/hero": 73,
  "landing/hero": 78,
  "presentation/assets": 77,
  "presentation/audience": 72,
  "presentation/budget": 76,
  "presentation/close": 74,
  "presentation/faq": 74,
  "presentation/pricing": 24,
  "presentation/process": 55,
  "presentation/task": 29,
  "advertising/assets": 64,
  "advertising/audience": 62,
  "advertising/budget": 66,
  "advertising/close": 32,
  "advertising/faq": 26,
  "advertising/hero": 37,
  "advertising/pricing": 74,
  "advertising/process": 50,
  "advertising/task": 38,
  "advertising/why": 74,
  "ai-video/assets": 62,
  "ai-video/audience": 29,
  "ai-video/cases": 78,
  "ai-video/close": 48,
  "ai-video/faq": 39,
  "ai-video/hero": 59,
  "ai-video/pricing": 48,
  "ai-video/process": 71,
  "ai-video/stats": 31,
  "ai-video/task": 52,
  "ai-video/versions": 76,
  "ai-video/why": 31,
  "image-film/assets": 62,
  "image-film/audience": 29,
  "image-film/budget": 70,
  "image-film/close": 57,
  "image-film/faq": 63,
  "image-film/hero": 69,
  "image-film/pricing": 32,
  "image-film/process": 67,
  "image-film/task": 75,
};

export function mobilePhotoFocus(src?: string) {
  const match = src?.match(/^\/images\/directions\/(.+)\.webp$/);
  return match ? `${focus[match[1]] ?? 50}% center` : undefined;
}

// Для фоновых стоковых фото сохраняем полноэкранную подачу, но привязываем
// вертикальный срез к человеку или предмету вместо десктопной текстовой колонки.
const stockFocus: Record<string, string> = {
  "ai-desk-ui": "58% 50%", "arch-3d-hand": "60% 48%",
  "artist-tablet": "70% 40%", "businesswoman-office": "29% 42%",
  "devs-night": "68% 42%", "dj-neon": "44% 45%",
  "hand-light-ring": "55% 52%", "holo-keyboard": "65% 48%",
  "man-laptop-dark": "60% 43%", "planner-desk": "50% 52%",
  "projector-life": "63% 46%", "server-room": "63% 45%",
  "smm-phone-bokeh": "54% 51%", "team-night-office": "37% 45%",
  "vr-neon-triangle": "57% 47%", "woman-3d-glasses": "85% 43%",
  "woman-coffee-desk": "58% 42%", "woman-tablet-white": "54% 72%",
  "stock-directing": "32% 43%", "stock-briefing": "48% 47%",
  "ai-neon-desk": "45% 48%", "ai-keyboard-neon": "32% 53%",
};

export function mobileBackgroundFocus(src?: string) {
  const match = src?.match(/^\/images\/(?:stock|blocks)\/(.+)\.(?:webp|jpg)$/);
  return match ? stockFocus[match[1]] ?? "50% 50%" : undefined;
}
