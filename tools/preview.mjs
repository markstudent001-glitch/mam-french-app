// Сборка превью в один HTML-файл: node tools/preview.mjs <куда>. Нужен esbuild (npx).
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const out = process.argv[2] || 'preview.html';
const esb = process.env.ESBUILD || 'npx -y esbuild';
const js = execSync(`${esb} js/app.js --bundle --format=iife --charset=utf8`, { maxBuffer: 1e8 }).toString().replace(/<\/script/g, '<\\/script');
const css = readFileSync('css/style.css', 'utf8').replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(f).toString('base64')})`);
// Тему в превью задаёт data-theme на корне.
const [light, dark] = [...css.matchAll(/:root \{([^}]*)\}/g)].map((m) => m[1]);
const themes = `:root[data-theme=light]{${light}}:root[data-theme=dark]{${dark}}`;
const about = 'Конспект-тренажёр французского для русскоязычных: схема правил, где каждое время выведено из предыдущего, интерактивный вывод форм глаголов, словарь с колодами, управлением и спряжениями, повторение по расписанию и экзамен. Похоже на Anki, совмещённый с конспектом грамматики. Светлая и тёмная тема, четыре вкладки.';
writeFileSync(out, readFileSync('index.html', 'utf8')
  .replace('</title>', () => `</title>\n  <meta name="claude:search" content="${about}">`)
  .replace(/\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>/g, '')
  .replace('<link rel="stylesheet" href="css/style.css">', () => `<style>${css}${themes}</style>`)
  .replace('<script type="module" src="js/app.js"></script>', () => `<script>window.PREVIEW = true;</script>\n<script>${js}</script>`));
