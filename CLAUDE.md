# CLAUDE.md

@AGENTS.md

Лог проверок черновика текстов вынесен в copy-draft-status.md (чтобы не тратить токены в каждой сессии).

## Проверка вёрстки (правило Егора)

На каждом скрине и при каждой правке UI сам ищи и первым делом называй наложения: текст на текст, текст шире своей карточки/рамки, кнопки и стрелки поверх контента, просвечивающий снизу контент. Сначала перечисли такие наложения, потом остальное. Не жди, пока Егор спросит.

Перед каждым деплоем (push в main или npm run deploy:ru) после правок вёрстки: `npm run build && npm run audit:overlaps`. Скрипт проходит все окна-сцены в размере телефона и падает, если текст лёг на текст или вылез из рамки; снимки сцен — в `_audit/`, их тоже просмотреть глазами (текст поверх рисунков скрипт не ловит).

## Стиль — плоский минимализм

Запрещено: вертикальные полоски-акценты слева от текста, glassmorphism (backdrop-filter, светлые блики по краям, градиентные рамки), glow-тени, градиенты на акцентных элементах. Карточки: сплошной фон + 1px solid нейтральная граница (токены `--flat-card-bg`, `--flat-card-border` в конце globals.css). Фоны секций: сплошной цвет или едва заметный однотонный переход.

## Отложенные эффекты

- Дым за курсором (src/components/layout/FluidSmoke.tsx) — выключен по просьбе Егора 2026-10-08, код сохранён. Включить: `SMOKE_ENABLED = true` в том же файле.

## Брифы

Брифы. Каждая страница услуги обязана иметь бриф своей категории. Конфиги — `src/features/brief/configs/*`, привязка — `registry.ts` (`serviceBriefMap`; подстраницы раздела наследуют бриф раздела). Ссылки с кнопок ведут на `/brief/<content|sites|smm|ai>`; в общих компонентах — `briefHrefForRoute(pathname)`, голый `/brief` на страницах услуг запрещён. Не меняй привязку, общий компонент Brief и конфиги, если задача прямо не про брифы. После любой правки страниц услуг запускай `npm run check:briefs` (он же в `prebuild`, сборка падает при поломке привязки). Заявки уходят через `/api/lead` (Resend) с типом `brief-<id>`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
