// Уменьшенные копии картинок для маленьких карточек (акции, форматы, блог).
// Оригиналы 1600–2200px нужны фонам на весь экран, а в карточке шириной
// 100–350px они только тратят трафик. Копии 900px хватает и на ретину.
// Запуск после добавления новых картинок: node scripts/gen-card-images.mjs
import { mkdir, readdir, stat, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.join(process.cwd(), "public/images");
const OUT = path.join(ROOT, "sm");
const WIDTH = 900;
const DIRS = ["stock", "blocks", "works", "blog"];
const list = [];

async function walk(dir) {
  for (const e of await readdir(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, e.name);
    if (e.isDirectory()) await walk(rel);
    else if (/\.(webp|jpe?g|png)$/i.test(e.name)) await make(rel);
  }
}

async function make(rel) {
  const src = path.join(ROOT, rel);
  const before = (await stat(src)).size;
  if (before < 60_000) return;
  const buf = await sharp(src).rotate().resize({ width: WIDTH, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  // Копия без заметной выгоды не нужна — карточка возьмёт оригинал.
  if (buf.length > before * 0.75) return;
  const out = path.join(OUT, `${rel}.webp`);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, buf);
  list.push([rel, before, buf.length]);
}

await rm(OUT, { recursive: true, force: true });
for (const d of DIRS) await walk(d);
for (const e of await readdir(ROOT)) if (/^service-.*\.(jpe?g|webp|png)$/i.test(e)) await make(e);

await writeFile(
  path.join(process.cwd(), "src/lib/card-images.json"),
  JSON.stringify(list.map(([r]) => r).sort(), null, 0) + "\n",
);
const kb = (i) => Math.round(list.reduce((a, x) => a + x[i], 0) / 1024);
console.log(`Копий: ${list.length}, было ${kb(1)} КБ, стало ${kb(2)} КБ`);
