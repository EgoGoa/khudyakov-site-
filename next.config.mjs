import { execSync } from "node:child_process";
import createNextIntlPlugin from "next-intl/plugin";

// Словари RU/EN — src/i18n/request.ts (без middleware, см. src/i18n/routing.ts).
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */

// Build id для заставки при входе (IntroSplash): короткий хэш текущего
// коммита, зашитый в бандл на этапе сборки. IntroSplash сверяет его с тем,
// что сохранён у посетителя — если сайт обновился (новый коммит = новый
// деплой), заставка играет ему ещё раз, даже если он уже видел её в эту
// сессию раньше. Без коммита (например, архив без .git) откатывается на
// время сборки — тоже меняется на каждом деплое, просто не читается глазом.
let buildId;
try {
  buildId = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
    .toString()
    .trim();
} catch {
  buildId = String(Date.now());
}

const nextConfig = {
  // Второй dev-сервер (превью другого чата) собирает в свою папку, чтобы не
  // делить .next и её блокировку с уже запущенным — см. .claude/launch.json.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Hides the round "N" dev badge; it never ships to production anyway.
  devIndicators: false,
  // Готовая заранее страница живёт в памяти час, а не 5 минут: сайт
  // статичный, меняется только при выкладке.
  experimental: { staleTimes: { static: 3600 } },
  env: {
    NEXT_PUBLIC_BUILD_ID: buildId,
  },
  // Копия на khudyakov-site.vercel.app закрыта от индекса: главный домен
  // для поиска — hdkv-ai.ru (src/lib/site.ts). Статичная сборка для reg.ru
  // этот конфиг не использует, так что там заголовка нет.
  async headers() {
    if (!process.env.VERCEL) return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
  async redirects() {
    return [
      { source: "/portfolio", destination: "/#works", permanent: false },
      // /brief used to bounce to the contact form; it is a real page now
    ];
  },
};

export default withNextIntl(nextConfig);
