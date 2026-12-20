// Уникальные версии абзацев от Редактора уникальности (bot/uniqueness.js).
// data/unique-texts.json: { "/url/": { updated, items: [{ from, to }] } } — на странице url
// абзац с текстом from заменяется на to. Сами тексты генератора не трогаем: если исходный
// абзац поменяют в коде, замена просто перестанет срабатывать.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'data', 'unique-texts.json');
const load = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {});

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&laquo;|&raquo;/g, '"').replace(/&mdash;|&ndash;/g, '—').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#?\w+;/g, ' ');
// Текст блока так, как его видит Редактор: без тегов, сущностей и лишних пробелов
const plain = (inner) => decode(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// «Листовой» блок: внутри нет других блоков (карточка-пункт с заголовком и абзацами — это несколько блоков)
const leaf = (tags) => new RegExp(`<(${tags})(\\s[^>]*)?>((?:(?!<(?:p|li|td|th|h[1-6]|summary|blockquote|div|ul|ol|section|article|details|table)[\\s>])[\\s\\S])*?)<\\/\\1>`, 'gi');
const BLOCK = leaf('p|li|td|h3|summary|blockquote');

function apply(html, entry) {
  if (!entry || !entry.items || !entry.items.length) return html;
  const map = new Map(entry.items.map((it) => [it.from, it.to]));
  let out = html.replace(BLOCK, (all, tag, attrs = '', inner) => {
    if (/<a\s/i.test(inner)) return all; // абзацы со ссылками не трогаем — ссылки важнее
    const to = map.get(plain(inner));
    return to ? `<${tag}${attrs}>${esc(to)}</${tag}>` : all;
  });
  // тот же текст в разметке вопросов-ответов (JSON-LD)
  for (const [from, to] of map) {
    const a = JSON.stringify(from).slice(1, -1);
    if (out.includes(a)) out = out.split(a).join(JSON.stringify(to).slice(1, -1));
  }
  return out;
}

module.exports = { load, apply, plain, leaf, FILE };
