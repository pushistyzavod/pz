// Контролёр: проверяет работу остальных помощников, пока она ещё не ушла на сайт.
// 1. Какие помощники в этот раз не сработали (шаги автопилота) — попадает в отчёт владельцу.
// 2. Тексты недели — статья, блоки городов (geo-boost) и страниц (seo-boost): правила
//    в коде (цены, обрывки кода, длина) и проверка Gemini на выдумки и ошибки.
//    Что можно — исправляет; что нельзя — убирает (блок — к прошлой версии, статью — снимает).
// 3. Собранный сайт: у изменённых страниц есть title и один h1, внутренние ссылки ведут
//    на существующие страницы, карта сайта не потеряла адреса. Если сайт сломан —
//    откатывает изменения недели и не даёт их выложить (blocked=true).
// Итог — bot/.out/review.json, строка в недельном отчёте.
// Запуск: node bot/reviewer.js (после всех помощников, до сохранения в репозиторий)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ask, parseJson } = require('./gemini');
const site = require('./publish');

const ROOT = path.join(__dirname, '..');
const PROTO = path.join(ROOT, 'prototype');
const OUT = path.join(__dirname, '.out');
const BOOSTS = { 'geo-boost.json': 'блок города', 'seo-boost.json': 'блок под запросы Яндекса' };

const FACTS = 'Фабрика «Пушистый Завод»: мягкие игрушки, маскоты, ростовые костюмы, ПВХ-фигурки, брелоки, магниты, джибитсы и мягкая продукция с логотипом для бизнеса. Производство в Москве, Иваново и Улан-Удэ. Тираж от 100 шт, бесплатный макет за 2–4 дня, сигнальный образец ~10 дней, тираж 3–6 недель, доставка по всей России, работа с юрлицами по договору, сертификаты. Рейтинг 4,6 на Яндекс Картах. Кейс: 13 000 Чебурашек для Фестиваля молодёжи 2026 за 21 день.';

// Без нейросети отсекаем только явный брак. Суммы в рублях и «гарантии» бывают уместны
// (налоговый порог, средние цены рынка) — их помечаем, а решает проверка Gemini.
const RULES = [[/undefined|NaN|\[object|lorem ipsum|\bТЕСТ\b/i, 'обрывок кода или тестовый текст']];
const HINTS = [[/\d[\d\s]*(₽|руб)/i, 'есть суммы в рублях — цены фабрики называть нельзя, суммы налогов и средние цены рынка можно'], [/гарантир/i, 'есть слово «гарантия» — обещать гарантий нельзя']];
const ruleProblems = (text) => RULES.filter(([re]) => re.test(text)).map(([, why]) => why);
const hints = (text) => HINTS.filter(([re]) => re.test(text)).map(([, why]) => why);

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] });
const headJson = (rel) => { try { return JSON.parse(git('show', `HEAD:${rel}`)); } catch (e) { return {}; } };
const plain = (s) => String(s || '').replace(/[<>]/g, '').replace(/"([^"]*)"/g, '«$1»').replace(/"/g, '').replace(/\s+/g, ' ').trim();
const blockText = (b) => [b.h2, ...(b.paras || []), ...(b.list || []), ...(b.faq || []).flatMap((f) => [f.q, f.a])].join('\n');

// 1. Шаги автопилота: outcome каждого помощника передаёт workflow
function agentFailures() {
  const names = { VIS: 'Разведчик (замеры)', STRAT: 'Стратег', DRAFT: 'Автор статьи', GEO: 'Гео-помощник', OPT: 'Оптимизатор страниц', AUDIT: 'Ревизор страниц', METRIKA: 'Аналитик Метрики', UNIQ: 'Редактор уникальности', PUB: 'Публикация статьи' };
  return Object.entries(names).filter(([k]) => process.env[`${k}_OUTCOME`] === 'failure').map(([, n]) => n);
}

// Проверка текста нейросетью: выдумки, противоречия справке, ошибки, переспам
async function aiReview(kind, text, context) {
  try {
    const { text: out } = await ask({
      fast: true,
      maxTokens: 8000,
      system: 'Ты — строгий редактор-фактчекер сайта фабрики игрушек. Находишь только реальные проблемы: выдуманные факты, клиенты, цифры и сроки, которых нет в справке и тексте страницы; противоречия справке; цены; обещания гарантий; грубые ошибки русского языка; бессмысленный повтор ключевых фраз. Стиль и вкусовщину не трогаешь.',
      schema: {
        type: 'OBJECT',
        properties: {
          verdict: { type: 'STRING', enum: ['ok', 'fix', 'reject'], description: 'ok — всё верно; fix — есть ошибки, их можно исправить заменами; reject — текст нельзя публиковать' },
          problems: { type: 'ARRAY', items: { type: 'STRING' }, description: 'кратко, что не так' },
          replacements: { type: 'ARRAY', items: { type: 'OBJECT', properties: { find: { type: 'STRING' }, replace: { type: 'STRING' } }, required: ['find', 'replace'] }, description: 'точные фрагменты из текста (без HTML-тегов, внутри одного абзаца) и их исправленные варианты; пустая замена — удалить фрагмент' },
        },
        required: ['verdict', 'problems', 'replacements'],
      },
      prompt: `Проверь ${kind} для сайта pushistyzavod.ru.

Справка о фабрике (верные факты): ${FACTS}
${context ? `\nЧто уже написано на странице (тоже верные факты):\n${context.slice(0, 6000)}\n` : ''}
${hints(text).length ? `Обрати внимание: ${hints(text).join('; ')}.\n` : ''}
Текст на проверку:
${text.slice(0, 20000)}`,
    });
    return parseJson(out);
  } catch (e) {
    console.log(`Gemini недоступен (${e.message}) — проверяю только правилами`);
    return null;
  }
}

const replaceIn = (s, reps) => reps.reduce((acc, r) => (r.find && acc.includes(r.find) ? acc.split(r.find).join(r.replace) : acc), s);

// 2а. Блоки городов и страниц, изменённые в этот запуск
async function reviewBoosts(report) {
  for (const [file, kind] of Object.entries(BOOSTS)) {
    const rel = `generator/data/${file}`;
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) continue;
    const now = JSON.parse(fs.readFileSync(full, 'utf8'));
    const before = headJson(rel);
    let touched = false;
    for (const [slug, block] of Object.entries(now)) {
      if (JSON.stringify(before[slug]) === JSON.stringify(block)) continue;
      report.checked++;
      const own = path.join(PROTO, slug, 'index.html');
      const page = fs.existsSync(own) ? own : path.join(PROTO, `${slug}.html`);
      const context = fs.existsSync(page) ? fs.readFileSync(page, 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') : '';
      let fixed = block;
      const r = await aiReview(kind, blockText(block), context);
      if (r && r.verdict === 'fix' && r.replacements.length) {
        const fix = (s) => plain(replaceIn(s, r.replacements));
        fixed = { ...block, h2: fix(block.h2), paras: (block.paras || []).map(fix).filter(Boolean), list: (block.list || []).map(fix).filter(Boolean), faq: (block.faq || []).map((f) => ({ q: fix(f.q), a: fix(f.a) })).filter((f) => f.q && f.a) };
      }
      const left = ruleProblems(blockText(fixed));
      if ((r && r.verdict === 'reject') || left.length || (fixed.paras || []).length < 2) {
        // не исправить — возвращаем прошлую версию блока (или убираем новый)
        if (before[slug]) now[slug] = before[slug]; else delete now[slug];
        report.removed.push(`${kind} /${slug}/: ${[...(r ? r.problems : []), ...left].join('; ') || 'слишком короткий'}`);
      } else if (fixed !== block) {
        now[slug] = fixed;
        report.fixed.push(`${kind} /${slug}/: ${r.problems.join('; ')}`);
      } else continue;
      touched = true;
    }
    if (touched) fs.writeFileSync(full, JSON.stringify(now, null, 2) + '\n');
    report.rebuild = report.rebuild || touched;
  }
}

// 2б. Статья недели (опубликована в этот запуск)
async function reviewArticles(report) {
  let published = [];
  try { published = JSON.parse(fs.readFileSync(path.join(OUT, 'published.json'), 'utf8')); } catch (e) { return; }
  for (const item of published) {
    const slug = item.url.replace(/\/$/, '').split('/').pop();
    const post = site.readPosts().find((p) => p.slug === slug);
    if (!post) continue;
    report.checked++;
    const text = [post.title, post.desc, post.body.replace(/<[^>]+>/g, ' '), ...(post.faq || []).flatMap((f) => [f.q, f.a])].join('\n');
    const r = await aiReview('статью блога', text, '');
    let patch = null;
    if (r && r.verdict === 'fix' && r.replacements.length) {
      patch = { body: replaceIn(post.body, r.replacements), desc: replaceIn(post.desc, r.replacements), faq: (post.faq || []).map((f) => ({ q: replaceIn(f.q, r.replacements), a: replaceIn(f.a, r.replacements) })) };
    }
    const after = patch ? [post.title, patch.desc, patch.body.replace(/<[^>]+>/g, ' '), ...patch.faq.flatMap((f) => [f.q, f.a])].join('\n') : text;
    const left = ruleProblems(after);
    if ((r && r.verdict === 'reject') || left.length) {
      site.unpublish(slug);
      // черновик — обратно в очередь: агент опубликует его заново только после исправления человеком
      const draftFile = fs.readdirSync(path.join(__dirname, 'drafts')).map((f) => path.join(__dirname, 'drafts', f)).find((f) => f.endsWith('.json') && JSON.parse(fs.readFileSync(f, 'utf8')).slug === slug);
      if (draftFile) fs.writeFileSync(draftFile, JSON.stringify({ ...JSON.parse(fs.readFileSync(draftFile, 'utf8')), status: 'rejected', rejectedBy: 'reviewer', problems: [...(r ? r.problems : []), ...left] }, null, 2) + '\n');
      report.removed.push(`статья «${post.title}»: ${[...(r ? r.problems : []), ...left].join('; ')}`);
    } else if (patch) {
      site.updatePost(slug, patch);
      report.fixed.push(`статья «${post.title}»: ${r.problems.join('; ')}`);
    }
  }
}

// 3. Собранный сайт
function changedHtml() {
  const files = git('status', '--porcelain', '--untracked-files=all', '--', 'prototype').split('\n')
    .map((l) => l.slice(3).trim().replace(/^"|"$/g, '')).filter((f) => f.endsWith('.html') && fs.existsSync(path.join(ROOT, f)));
  return files.map((f) => path.join(ROOT, f));
}

function urlExists(href) {
  const p = decodeURI(href.split(/[?#]/)[0]);
  if (!p || p === '/') return true;
  if (/^\/(api|crm)\//.test(p)) return true;
  const clean = p.replace(/\/$/, '');
  const base = p.startsWith('/prototype/') ? path.join(ROOT, clean) : path.join(PROTO, clean);
  return [base, `${base}.html`, path.join(base, 'index.html')].some((f) => fs.existsSync(f));
}

function siteProblems() {
  const problems = [];
  for (const file of changedHtml().filter((f) => !/yandex_|google[0-9a-f]+\.html|[\/]crm[\/]/.test(f))) {
    const html = fs.readFileSync(file, 'utf8');
    const name = path.relative(PROTO, file);
    if (!/<title>[^<]{5,}<\/title>/.test(html)) problems.push(`${name}: нет заголовка title`);
    if (/<\/html>/.test(html) === false) problems.push(`${name}: страница обрывается`);
    const h1 = (html.match(/<h1[\s>]/g) || []).length;
    if (!/\b404\b/.test(name) && h1 !== 1) problems.push(`${name}: заголовков h1 — ${h1}`);
    if (/undefined|\[object Object\]|NaN<\//.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) problems.push(`${name}: обрывки кода в тексте`);
    const broken = [...new Set([...html.matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1]).filter((h) => !h.startsWith('//') && !urlExists(h)))];
    if (broken.length) problems.push(`${name}: битые ссылки ${broken.slice(0, 3).join(', ')}`);
  }
  const count = (s) => (s.match(/<loc>/g) || []).length;
  const map = path.join(PROTO, 'sitemap.xml');
  if (fs.existsSync(map)) {
    let before = 0;
    try { before = count(git('show', 'HEAD:prototype/sitemap.xml')); } catch (e) {}
    const now = count(fs.readFileSync(map, 'utf8'));
    if (before && now < before - 2) problems.push(`карта сайта: было ${before} адресов, стало ${now}`);
  }
  return problems;
}

// Откат всего, что помощники изменили на сайте в этот запуск
function rollback() {
  git('checkout', 'HEAD', '--', 'prototype', 'generator/data', 'generator/pages-manifest.json');
  git('clean', '-fdq', '--', 'prototype', 'generator/data');
  // статья недели снова ждёт публикации — выйдет на следующей неделе
  const live = new Set(site.readPosts().map((p) => p.slug));
  const dir = path.join(__dirname, 'drafts');
  fs.readdirSync(dir).filter((f) => f.endsWith('.json')).forEach((f) => {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (d.status === 'published' && d.slug && !live.has(d.slug)) fs.writeFileSync(path.join(dir, f), JSON.stringify({ ...d, status: 'pending' }, null, 2) + '\n');
  });
}

async function run() {
  const report = { failed: agentFailures(), checked: 0, fixed: [], removed: [], site: [], blocked: false, rebuild: false };
  await reviewBoosts(report);
  await reviewArticles(report);
  if (report.rebuild) execFileSync(process.execPath, [path.join(ROOT, 'generator', 'generate.js')], { stdio: 'inherit', env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
  report.site = siteProblems();
  if (report.site.length) {
    rollback();
    report.blocked = true;
  }
  delete report.rebuild;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'review.json'), JSON.stringify(report, null, 2));
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `blocked=${report.blocked}\n`);
  console.log(JSON.stringify(report, null, 2));
  return report;
}

// Строка для недельного отчёта (bot/visibility.js)
function summary() {
  let r;
  try { r = JSON.parse(fs.readFileSync(path.join(OUT, 'review.json'), 'utf8')); } catch (e) {
    // без проверки изменения недели на сайт не выкладываются (условие deploy в seo-agent.yml)
    return process.env.GITHUB_ACTIONS ? '\n\n🛡 Контролёр не смог проверить работу помощников — изменения этой недели не выложены, повторим в следующий понедельник.' : '';
  }
  const lines = [];
  if (r.failed.length) lines.push(`⚠️ Не сработали: ${r.failed.join(', ')} — повторят на следующей неделе`);
  if (r.fixed.length) lines.push(`✏️ Исправлено: ${r.fixed.join('\n   ')}`);
  if (r.removed.length) lines.push(`🚫 Не пропущено на сайт: ${r.removed.join('\n   ')}`);
  if (r.blocked) lines.push(`⛔ Сайт после изменений собрался с ошибками — изменения недели отменены, сайт остался прежним:\n   ${r.site.slice(0, 5).join('\n   ')}`);
  if (!lines.length) lines.push(`Проверено материалов: ${r.checked}, ошибок нет`);
  return `\n\n🛡 Контролёр:\n${lines.join('\n')}`;
}

if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });

module.exports = { run, summary, siteProblems, ruleProblems };
