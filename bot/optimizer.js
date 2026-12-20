// Оптимизатор страниц: раз в неделю поднимает запросы Яндекса с 6–20 места в топ-10.
// По замерам разведчика (bot/visibility.json, данные Вебмастера) находит 2 страницы,
// у которых больше всего показов на 6–20 месте, и дописывает на каждую блок под эти
// запросы: раздел с ответом на то, что ищут люди, и вопросы-ответы. Только факты,
// которые уже есть на странице и в справке о фабрике, — без новых цифр, цен и клиентов.
// Блоки — generator/data/seo-boost.json, generate.js выводит их на страницы.
// Запуск: node bot/optimizer.js — обновить 2 страницы и пересобрать сайт
const fs = require('fs');
const path = require('path');
const { ask, parseJson } = require('./gemini');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'generator', 'data', 'seo-boost.json');
const LAST = path.join(__dirname, '.out', 'optimizer.json');
const HISTORY = path.join(__dirname, 'visibility.json');
const PER_WEEK = 2;
const REST_DAYS = 28; // страницу трогаем не чаще раза в 4 недели — Яндексу нужно время пересчитать позиции
const SITE = 'https://pushistyzavod.ru';
// Ручные главные страницы: блок вставляет generate.js между метками BOOST, файл — prototype/<slug>.html
const CORE = { '/': 'index', '/soft-toys/': 'soft-toys', '/pvc-figures/': 'pvc-figures' };

const FACTS = 'Фабрика «Пушистый Завод»: мягкие игрушки, маскоты, ростовые костюмы, ПВХ-фигурки, брелоки, магниты, джибитсы и мягкая продукция с логотипом для бизнеса. Производство в Москве, Иваново и Улан-Удэ. Тираж от 100 шт, бесплатный макет за 2–4 дня, сигнальный образец ~10 дней, тираж 3–6 недель, доставка по всей России, работа с юрлицами по договору, сертификаты. Рейтинг 4,6 на Яндекс Картах. Кейс: 13 000 Чебурашек для Фестиваля молодёжи 2026 за 21 день.';

const plain = (s) => String(s || '').replace(/[<>]/g, '').replace(/"([^"]*)"/g, '«$1»').replace(/"/g, '').replace(/\s+/g, ' ').trim();

// Страницы, которые собирает генератор (главная, «Мягкие игрушки» и «ПВХ» — отдельно, см. CORE)
function landingSlugs() {
  const d = (f) => require(`../generator/data/${f}`);
  const all = [...d('catalog'), ...d('gifts'), ...d('holidays'), ...d('industries'), ...d('industries2'), ...d('services'), ...d('plastic'), ...d('cities')];
  const noindex = new Set([...require('../generator/data/noindex.json'), ...Object.keys(require('../generator/data/merged.json'))]);
  return new Map(all.filter((p) => !noindex.has(p.url)).map((p) => [`/${p.slug}/`, p.slug]));
}

function pickPages(boost, now) {
  const history = fs.existsSync(HISTORY) ? JSON.parse(fs.readFileSync(HISTORY, 'utf8')) : [];
  const y = (history[history.length - 1] || {}).yandex;
  if (!y || !y.queries) return [];
  const slugs = landingSlugs();
  const pages = {};
  y.queries.filter((q) => q.url && q.position >= 6 && q.position <= 20).forEach((q) => {
    const url = q.url.replace(SITE, '');
    if (!slugs.has(url)) return;
    (pages[url] = pages[url] || { url, slug: slugs.get(url), shows: 0, queries: [] }).shows += q.shows;
    pages[url].queries.push(q);
  });
  const rested = (p) => !boost[p.slug] || now - new Date(boost[p.slug].updated).getTime() > REST_DAYS * 864e5;
  // Главные страницы: самые денежные запросы. Берём одну в неделю (каждая — примерно раз в месяц), позиции 4–20
  const core = {};
  y.queries.filter((q) => q.url && q.position >= 4 && q.position <= 20).forEach((q) => {
    const url = q.url.replace(SITE, '');
    if (!CORE[url]) return;
    (core[url] = core[url] || { url, slug: CORE[url], core: true, shows: 0, queries: [] }).shows += q.shows;
    core[url].queries.push(q);
  });
  const topCore = Object.values(core).filter(rested).sort((a, b) => b.shows - a.shows).slice(0, 1);
  return [...topCore, ...Object.values(pages).filter(rested).sort((a, b) => b.shows - a.shows).slice(0, PER_WEEK)];
}

// Текст страницы — чтобы блок не повторял то, что уже написано, и опирался на её факты
function pageText(slug) {
  const own = path.join(ROOT, 'prototype', slug, 'index.html');
  const html = fs.readFileSync(fs.existsSync(own) ? own : path.join(ROOT, 'prototype', `${slug}.html`), 'utf8');
  const main = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<header[\s\S]*?<\/header>|<footer[\s\S]*?<\/footer>/g, ' ');
  return main.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, fs.existsSync(own) ? 7000 : 14000);
}

async function boostBlock(page, now, feedback = '') {
  const queries = page.queries.sort((a, b) => b.shows - a.shows).slice(0, 15);
  const { text } = await ask({
    fast: true,
    maxTokens: 6000,
    system: 'Ты — SEO-редактор B2B-сайта фабрики игрушек. Пишешь полезный текст для заказчиков, а не для роботов: по-русски, просто, конкретно. Не выдумываешь факты.',
    schema: {
      type: 'OBJECT',
      properties: {
        h2: { type: 'STRING', description: 'заголовок раздела, естественно содержит главный запрос' },
        paras: { type: 'ARRAY', items: { type: 'STRING' }, description: '2–3 абзаца по 2–4 предложения: отвечают на то, что ищут по этим запросам' },
        list: { type: 'ARRAY', items: { type: 'STRING' }, description: '3–6 пунктов: шаги, варианты или что нужно для заказа' },
        faq: { type: 'ARRAY', items: { type: 'OBJECT', properties: { q: { type: 'STRING' }, a: { type: 'STRING' } }, required: ['q', 'a'] }, description: '3 вопроса заказчика по этим запросам с ответами по 1–3 предложения' },
      },
      required: ['h2', 'paras', 'list', 'faq'],
    },
    prompt: `${page.note || `Страница ${SITE}${page.url} в Яндексе стоит на ${page.core ? '4–20' : '6–20'} месте по этим запросам (запрос — место — показов за 2 недели):
${queries.map((q) => `- ${q.text} — ${q.position} — ${q.shows}`).join('\n')}`}

Текст страницы сейчас:
${pageText(page.slug)}

Справка о фабрике: ${FACTS}

Напиши новый раздел для этой страницы, который лучше отвечает на эти запросы: что человек хочет узнать, набирая их, и как это заказать у нас. Используй формулировки запросов естественно, каждую 1–2 раза, без перечисления ключевых слов. Не повторяй абзацы, которые уже есть на странице.
Правила: только факты из текста страницы и справки; не называй цены; не придумывай клиентов, цифры и сроки; не обещай гарантий; если запрос про штучный заказ (1 игрушка), честно напиши, что мы работаем с тиражами от 100 шт.${feedback}`,
  });
  const r = parseJson(text);
  const block = {
    h2: plain(r.h2),
    paras: (r.paras || []).map(plain).filter(Boolean).slice(0, 3),
    list: (r.list || []).map(plain).filter(Boolean).slice(0, 6),
    faq: (r.faq || []).slice(0, 3).map((f) => ({ q: plain(f.q), a: plain(f.a) })).filter((f) => f.q && f.a),
    queries: queries.slice(0, 5).map((q) => ({ text: q.text, position: q.position })),
    updated: new Date(now).toISOString().slice(0, 10),
  };
  // Редактор уникальности: новый раздел не должен повторять тексты сайта — иначе одна попытка переписать
  const u = require('./uniqueness').repeats([...block.paras, ...block.list, ...block.faq.map((f) => f.a)].join(' '));
  if (u.uniqueness >= 75) return block;
  if (feedback) throw new Error(`раздел повторяет другие страницы сайта (${u.uniqueness}% уникальности)`);
  console.log(`   ${page.url}: уникальность раздела ${u.uniqueness}% — переписываю`);
  return boostBlock(page, now, `\n\nВажно: прошлый вариант почти дословно повторял тексты других страниц сайта (${u.matches.map((m) => m.url).join(', ')}). Эти фразы уже есть на сайте — не используй их и не пересказывай близко к тексту:\n${u.sentences.map((t) => '- ' + t).join('\n')}`);
}

async function run() {
  const boost = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
  const now = Date.now();
  const done = [];
  for (const page of pickPages(boost, now)) {
    try {
      const block = await boostBlock(page, now);
      if (block.paras.length < 2 || block.faq.length < 2) throw new Error('слишком короткий блок');
      boost[page.slug] = block;
      done.push({ url: `${SITE}${page.url}`, h2: block.h2, queries: block.queries });
      console.log(`✓ ${page.url}: ${block.h2}`);
    } catch (e) {
      console.log(`✗ ${page.url}: ${e.message}`);
    }
  }
  if (!done.length) return done;
  fs.writeFileSync(FILE, JSON.stringify(boost, null, 2) + '\n');
  require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'generator', 'generate.js')], { stdio: 'inherit', env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
  fs.mkdirSync(path.dirname(LAST), { recursive: true });
  fs.writeFileSync(LAST, JSON.stringify(done));
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=true\nurls=${done.map((d) => d.url).join(' ')}\n`);
  return done;
}

if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });

module.exports = { run, pickPages, boostBlock, landingSlugs, pageText };
