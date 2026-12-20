#!/usr/bin/env node
// Редактор уникальности: следит, чтобы тексты страниц сайта не повторяли друг друга.
// Яндекс считает почти одинаковые страницы дублями: показывает одну, остальные «склеивает» и не ранжирует.
//
// Как считает: текст каждой страницы (без меню, подвала, форм) режется на «шинглы» — цепочки из 5 слов подряд.
// Уникальность страницы = доля её шинглов, которых нет ни на одной другой странице сайта.
// Шинглы, которые есть почти на всех страницах (общие блоки шаблона: «как мы работаем», призыв к заявке),
// считаются отдельно — это нормально для сайта, но много таких блоков размывает страницу.
//
//   node bot/uniqueness.js          — проверить сайт, на 10 худших страницах переписать повторные абзацы, пересобрать сайт
//   node bot/uniqueness.js report   — только отчёт, ничего не менять
//   node bot/uniqueness.js check <файл.html|текст> — насколько новый текст повторяет сайт (для статей и блоков)
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PROTO = path.join(ROOT, 'prototype');
const OUT = path.join(__dirname, '.out');
const HISTORY = path.join(__dirname, 'uniqueness.json');
const UT = require('../generator/unique-texts');
const SITE = 'https://pushistyzavod.ru';
const N = 5; // длина шингла в словах
const TEMPLATE_SHARE = 0.25; // шингл на ≥25% страниц — общий блок шаблона
const LOW = 70; // уникальность ниже 70% — страница под риском «склейки»
const PAGES_PER_WEEK = 10; // сколько худших страниц дорабатывать за неделю
const BLOCKS_PER_PAGE = 10; // и сколько повторных абзацев на каждой

const noindex = () => { try { return new Set(require('../generator/data/noindex.json')); } catch (e) { return new Set(); } };

// Все опубликованные страницы: url → html
function sitePages() {
  const out = [];
  const skip = noindex();
  const walk = (dir, url) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) {
        if (['css', 'js', 'img', 'images', 'fonts', 'assets', 'crm', 'admin', 'photos', 'works'].includes(name) && url === '/') continue;
        walk(full, `${url}${name}/`);
      } else if (name === 'index.html' || (url === '/' && /^(soft-toys|pvc-figures)\.html$/.test(name))) {
        const u = name === 'index.html' ? url : `/${name.replace('.html', '')}/`;
        const html = fs.readFileSync(full, 'utf8');
        if (/<meta name="robots" content="noindex/i.test(html) || skip.has(u)) continue;
        out.push({ url: u, file: full, html });
      }
    }
  };
  walk(PROTO, '/');
  return out;
}

// Текст страницы блоками (абзацы, пункты, ячейки, вопросы) — без меню, подвала, форм, скриптов
function blocks(html) {
  let h = html.replace(/<(script|style|svg|header|footer|nav|form|noscript)[\s\S]*?<\/\1>/gi, ' ');
  h = h.replace(/<p class="(core-links|crumbs)[\s\S]*?<\/p>/gi, ' ').replace(/<(div|section) class="related[\s\S]*?<\/\1>/gi, ' ');
  const out = [];
  const re = UT.leaf('p|li|td|h2|h3|summary|blockquote');
  let m;
  while ((m = re.exec(h))) {
    const text = UT.plain(m[3]);
    // отзывы клиентов — подлинные цитаты, они стоят на многих страницах намеренно: не считаем и не переписываем
    if (text.split(' ').length >= 4 && !/^[«"]/.test(text)) out.push(text);
  }
  return out;
}

const tokens = (text) => text.toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я0-9]+/).filter(Boolean);
function shingles(text) {
  const w = tokens(text);
  const out = [];
  for (let i = 0; i + N <= w.length; i++) out.push(w.slice(i, i + N).join(' '));
  return out;
}

function analyze(pages = sitePages()) {
  const where = new Map(); // шингл → множество страниц
  for (const p of pages) {
    p.blocks = blocks(p.html);
    p.sh = new Set(p.blocks.flatMap(shingles));
    for (const s of p.sh) { if (!where.has(s)) where.set(s, new Set()); where.get(s).add(p.url); }
  }
  const templateMin = Math.max(3, Math.ceil(pages.length * TEMPLATE_SHARE));
  const isTemplate = (s) => where.get(s).size >= templateMin;
  const res = pages.map((p) => {
    const all = [...p.sh];
    const own = all.filter((s) => !isTemplate(s));
    const unique = own.filter((s) => where.get(s).size === 1).length;
    // с какими страницами больше всего общих (нешаблонных) фраз
    const overlap = new Map();
    for (const s of own) for (const u of where.get(s)) if (u !== p.url) overlap.set(u, (overlap.get(u) || 0) + 1);
    const twins = [...overlap].map(([url, n]) => ({ url, share: Math.round((n / own.length) * 100) })).sort((a, b) => b.share - a.share).slice(0, 3);
    // абзацы, которые почти целиком повторяются на других страницах (не шаблон)
    const repeated = p.blocks.map((text) => {
      const sh = shingles(text).filter((s) => !isTemplate(s));
      if (sh.length < 6) return null;
      const dup = sh.filter((s) => where.get(s).size > 1);
      const others = new Set(dup.flatMap((s) => [...where.get(s)].filter((u) => u !== p.url)));
      return dup.length / sh.length >= 0.6 ? { text, share: Math.round((dup.length / sh.length) * 100), others: [...others].slice(0, 5) } : null;
    }).filter(Boolean);
    return {
      url: p.url,
      words: tokens(p.blocks.join(' ')).length,
      uniqueness: own.length ? Math.round((unique / own.length) * 100) : 100,
      template: all.length ? Math.round(((all.length - own.length) / all.length) * 100) : 0,
      twins,
      repeated,
    };
  });
  return { pages: res, where, isTemplate, templateMin };
}

// Насколько новый текст повторяет страницы сайта: доля его шинглов, которые уже есть на сайте (без шаблона)
function checkText(text, data = analyze()) {
  const sh = [...new Set(shingles(text))].filter((s) => !(data.where.has(s) && data.isTemplate(s)));
  if (!sh.length) return { uniqueness: 100, matches: [] };
  const hit = new Map();
  let dup = 0;
  for (const s of sh) {
    const on = data.where.get(s);
    if (!on) continue;
    dup++;
    for (const u of on) hit.set(u, (hit.get(u) || 0) + 1);
  }
  const matches = [...hit].map(([url, n]) => ({ url, share: Math.round((n / sh.length) * 100) })).sort((a, b) => b.share - a.share).slice(0, 5);
  return { uniqueness: Math.round(((sh.length - dup) / sh.length) * 100), matches };
}

// Предложения нового текста, которые уже есть на сайте почти дословно — их автору нужно переписать
let cached;
function repeats(text, data = cached || (cached = analyze())) {
  const check = checkText(text, data);
  const sentences = text.replace(/<[^>]+>/g, ' ').split(/(?<=[.!?])\s+/).map((t) => t.trim()).filter((t) => t.split(' ').length >= 6);
  const dup = sentences.filter((t) => {
    const sh = shingles(t).filter((x) => !(data.where.has(x) && data.isTemplate(x)));
    return sh.length && sh.filter((x) => data.where.has(x)).length / sh.length >= 0.5;
  });
  return { uniqueness: check.uniqueness, matches: check.matches, sentences: dup.slice(0, 8) };
}

// Кандидаты на переписывание: повторные абзацы и пункты худших страниц.
// Не трогаем отзывы клиентов (цитаты), абзацы со ссылками, короткие строки и общие блоки шаблона.
function candidates(report, unique) {
  const pages = sitePages();
  const html = new Map(pages.map((p) => [p.url, p.html]));
  const copies = new Map(); // точный текст абзаца → на скольких страницах он стоит
  for (const p of pages) for (const t of new Set(blocks(p.html))) copies.set(t, (copies.get(t) || 0) + 1);
  const rewrittenNow = new Map();
  const out = [];
  for (const p of report.pages.filter((x) => x.uniqueness < LOW).sort((a, b) => a.uniqueness - b.uniqueness)) {
    if (out.length >= PAGES_PER_WEEK) break;
    const done = new Set(((unique[p.url] || {}).items || []).map((it) => it.to));
    const items = [];
    const re = UT.leaf('p|li');
    const h = html.get(p.url).replace(/<(script|style|svg|header|footer|nav|form|noscript|blockquote)[\s\S]*?<\/\1>/gi, ' ');
    let m;
    while ((m = re.exec(h)) && items.length < BLOCKS_PER_PAGE) {
      if (/<a\s/i.test(m[3]) || /class="(core-links|crumbs)/.test(m[2] || '')) continue;
      const text = UT.plain(m[3]);
      if (done.has(text) || /^[«"*]/.test(text) || text.split(' ').length < 8) continue;
      const sh = shingles(text).filter((x) => !report.isTemplate(x));
      if (sh.length < 4) continue;
      const share = sh.filter((x) => report.where.get(x).size > 1).length / sh.length;
      if (share < 0.5) continue;
      // абзац стоит на 2 страницах и на одной его уже переписали в этот раз — второй экземпляр теперь уникален
      if ((copies.get(text) || 1) - (rewrittenNow.get(text) || 0) <= 1 && copies.get(text) > 1) continue;
      if (items.some((it) => it.text === text)) continue;
      items.push({ text, share: Math.round(share * 100) });
      rewrittenNow.set(text, (rewrittenNow.get(text) || 0) + 1);
    }
    if (items.length) out.push({ url: p.url, uniqueness: p.uniqueness, twins: p.twins, items, title: pageTitle(html.get(p.url), p.url) });
  }
  return out;
}

const numbers = (t) => (t.replace(/\s(?=\d{3}\b)/g, '').match(/\d+([.,]\d+)?/g) || []);

// Автор: переписывает повторные абзацы страницы своими словами, под её тему
async function rewritePage(page) {
  const { ask, parseJson } = require('./gemini');
  const { text } = await ask({
    maxTokens: 8000,
    system: 'Ты — сильный редактор-копирайтер B2B-сайта фабрики игрушек на заказ. Пишешь живо, конкретно и по делу, для заказчика, а не для поискового робота. Короткие предложения, без штампов («уникальный», «идеально подходит», «широкий ассортимент», «индивидуальный подход», «в кратчайшие сроки»). Не выдумываешь факты.',
    schema: { type: 'OBJECT', properties: { texts: { type: 'ARRAY', items: { type: 'STRING' }, description: 'новые версии абзацев в том же порядке и том же количестве' } }, required: ['texts'] },
    prompt: `Страница «${page.title}» (${SITE}${page.url}). Её текст почти дословно повторяет другие страницы сайта (${page.twins.map((t) => t.url).join(', ')}), поэтому Яндекс считает их похожими и может не показывать.

Перепиши каждый абзац ниже заново: тот же смысл и те же факты, но другими словами и с привязкой к теме именно этой страницы — к её товару, отрасли или городу. Каждый абзац — отдельный элемент массива, в том же порядке.
Правила:
- не бери из исходника цепочки из 4 и более слов подряд;
- объём каждого абзаца примерно как в исходнике;
- никаких новых цифр, цен, сроков, клиентов, гарантий и обещаний — только то, что есть в исходнике;
- без HTML и без кавычек-ёлочек вокруг всего абзаца.

Абзацы:
${page.items.map((it, i) => `${i + 1}. ${it.text}`).join('\n')}`,
  });
  const arr = parseJson(text).texts || [];
  return page.items.map((it, i) => String(arr[i] || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
}

function pageTitle(html, url) {
  const m = html && html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  return m ? UT.plain(m[1]) : url;
}

// Замены, у которых исходный абзац исчез со страницы (текст в генераторе поменяли), больше не нужны
function prune(unique) {
  const pages = new Map(sitePages().map((p) => [p.url, new Set(blocks(p.html))]));
  for (const [url, e] of Object.entries(unique)) {
    const have = pages.get(url);
    e.items = have ? e.items.filter((it) => have.has(it.to)) : [];
    if (!e.items.length) delete unique[url];
  }
  return unique;
}

function summarize(report) {
  const pages = report.pages;
  const avg = pages.length ? Math.round(pages.reduce((s, p) => s + p.uniqueness, 0) / pages.length) : 100;
  const low = pages.filter((p) => p.uniqueness < LOW).sort((a, b) => a.uniqueness - b.uniqueness);
  const avgTemplate = pages.length ? Math.round(pages.reduce((s, p) => s + p.template, 0) / pages.length) : 0;
  return { date: new Date().toISOString().slice(0, 10), pages: pages.length, avg, avgTemplate, low: low.length, worst: low.slice(0, 10).map((p) => ({ url: p.url, uniqueness: p.uniqueness, twin: p.twins[0] || null })) };
}

async function run({ dry = false } = {}) {
  let report = analyze();
  const done = [];
  if (!dry) {
    const unique = prune(UT.load());
    const today = new Date().toISOString().slice(0, 10);
    for (const page of candidates(report, unique)) {
      let fresh;
      try { fresh = await rewritePage(page); } catch (e) { console.log(`✗ ${page.url}: ${e.message}`); continue; }
      const ok = [];
      page.items.forEach((it, i) => {
        const t = fresh[i];
        if (!t || t.split(' ').length < it.text.split(' ').length * 0.6) return console.log(`  − ${page.url}: абзац ${i + 1} слишком короткий`);
        const extra = numbers(t).filter((n) => !numbers(it.text).includes(n));
        if (extra.length) return console.log(`  − ${page.url}: абзац ${i + 1} с новыми цифрами (${extra.join(', ')}) — не беру`);
        const check = checkText(t, report);
        if (check.uniqueness < 80) return console.log(`  − ${page.url}: абзац ${i + 1} всё ещё повторяет сайт (${check.uniqueness}%)`);
        ok.push({ from: it.text, to: t });
      });
      if (!ok.length) continue;
      const e = unique[page.url] || { items: [] };
      e.items = [...e.items.filter((x) => !ok.some((o) => o.from === x.from)), ...ok];
      e.updated = today;
      unique[page.url] = e;
      done.push({ url: page.url, before: page.uniqueness, blocks: ok.length });
      console.log(`✓ ${page.url}: переписано абзацев ${ok.length} из ${page.items.length}`);
    }
    fs.writeFileSync(UT.FILE, JSON.stringify(unique, null, 2) + '\n');
    if (done.length) {
      require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'generator', 'generate.js')], { stdio: 'inherit', env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
      const before = new Map(report.pages.map((p) => [p.url, p.uniqueness]));
      report = analyze();
      for (const d of done) d.after = (report.pages.find((p) => p.url === d.url) || {}).uniqueness;
      done.forEach((d) => { d.before = before.get(d.url); });
      if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=true\nurls=${done.map((d) => SITE + d.url).join(' ')}\n`);
    }
  }
  const sum = summarize(report);
  sum.rewritten = done;
  const hist = fs.existsSync(HISTORY) ? JSON.parse(fs.readFileSync(HISTORY, 'utf8')) : [];
  if (!dry) {
    fs.writeFileSync(HISTORY, JSON.stringify([...hist.filter((h) => h.date !== sum.date), { date: sum.date, pages: sum.pages, avg: sum.avg, low: sum.low }].slice(-26), null, 2) + '\n');
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'uniqueness.json'), JSON.stringify(sum, null, 2));
  return { report, sum };
}

// Строки для недельного отчёта владельцу
function summary() {
  let s;
  try { s = JSON.parse(fs.readFileSync(path.join(OUT, 'uniqueness.json'), 'utf8')); } catch (e) { return ''; }
  const hist = fs.existsSync(HISTORY) ? JSON.parse(fs.readFileSync(HISTORY, 'utf8')) : [];
  const prev = hist.filter((h) => h.date < s.date).pop();
  const trend = prev ? ` (было ${prev.avg}%)` : '';
  const lines = [`\n✍️ Уникальность текстов: в среднем ${s.avg}%${trend} по ${s.pages} страницам.`];
  if (s.low) lines.push(`Похожи на другие страницы: ${s.low} — ${s.worst.slice(0, 3).map((w) => `${w.url} (${w.uniqueness}%)`).join(', ')}.`);
  if (s.rewritten && s.rewritten.length) lines.push(`Переписал повторы на ${s.rewritten.length} стр.: ${s.rewritten.slice(0, 4).map((r) => `${r.url} ${r.before}→${r.after}%`).join(', ')}.`);
  return lines.join('\n');
}

module.exports = { analyze, checkText, repeats, blocks, shingles, sitePages, summary, run };

if (require.main === module) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'check') {
    const text = arg && fs.existsSync(arg) ? blocks(fs.readFileSync(arg, 'utf8')).join('\n') : (arg || '');
    console.log(JSON.stringify(checkText(text), null, 2));
  } else {
    run({ dry: cmd === 'report' }).then(({ report, sum }) => {
      console.log(`Страниц: ${sum.pages}. Средняя уникальность: ${sum.avg}%. Общие блоки шаблона: ${sum.avgTemplate}% текста. Ниже ${LOW}%: ${sum.low}.`);
      for (const p of report.pages.sort((a, b) => a.uniqueness - b.uniqueness).slice(0, cmd === 'report' ? 25 : 10)) {
        console.log(`${String(p.uniqueness).padStart(3)}%  ${p.url}  (${p.words} сл., шаблон ${p.template}%)  похожа на: ${p.twins.map((t) => `${t.url} ${t.share}%`).join(', ')}`);
      }
    }).catch((e) => { console.error(e.message); process.exit(1); });
  }
}
