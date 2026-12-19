// Ревизор страниц: раз в неделю ищет на сайте «мёртвый груз» — страницы, которые Яндекс не показывает.
//  1. Снимок: сколько показов в Яндексе у каждой страницы за 2 недели (Вебмастер) и есть ли она в поиске.
//     Снимки копятся в bot/pages-history.json — решения принимаются по 8+ неделям, а не по одной.
//  2. Спящая страница (старше 90 дней, ни одного показа за 8+ недель) — сначала «оживляем»: дописываем
//     полезный раздел и вопросы-ответы по её теме (generator/data/seo-boost.json, revive: true). До 3 в неделю.
//     Страница старше 90 дней, которой нет в поиске Яндекса и нет показов, — спящая сразу, без 8 недель ожидания.
//  3. Оживлённая 60+ дней назад и всё равно без показов — закрываем от поиска (generator/data/noindex.json):
//     страница остаётся на сайте для посетителей и рекламы, но не тянет вниз оценку сайта. До 2 в неделю.
//  Защита: если Яндекс отдал заметно меньше данных, чем обычно (сбой статистики), ничего не трогаем.
// Запуск: node bot/pages-audit.js
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const opt = require('./optimizer');

const ROOT = path.join(__dirname, '..');
const HISTORY = path.join(__dirname, 'pages-history.json');
const BOOST = path.join(ROOT, 'generator', 'data', 'seo-boost.json');
const NOINDEX = path.join(ROOT, 'generator', 'data', 'noindex.json');
const OUT = path.join(__dirname, '.out', 'audit.json');
const SITE = 'https://pushistyzavod.ru';
const HOST = 'https:pushistyzavod.ru:443';
const DAY = 864e5;
const MIN_AGE = 90; // новой странице Яндекс даёт время
const DEAD_SPAN = 56; // без показов столько дней подряд — спящая
const REVIVE_WAIT = 60; // после оживления ждём столько дней
const PER_WEEK = 2; // скрываем не больше 2 в неделю
// Служебные страницы, на которые ведут ссылки со всего сайта: дорабатываем, но из поиска не убираем
const KEEP = new Set(['/dostavka-po-rf/', '/besplatny-maket/', '/kontrol-kachestva/', '/sertifikaciya-igrushek/']);
const REVIVE_PER_WEEK = 3;

const today = () => new Date().toISOString().slice(0, 10);
const days = (a, b) => (new Date(b) - new Date(a)) / DAY;
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };

async function webmaster() {
  const token = process.env.YANDEX_WEBMASTER_TOKEN;
  if (!token) throw new Error('нет токена Вебмастера');
  const api = (url, body) => fetch(`https://api.webmaster.yandex.net/v4${url}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `OAuth ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  }).then((r) => r.json());
  const { user_id: uid } = await api('/user');
  if (!uid) throw new Error('токен Вебмастера не работает');
  const base = `/user/${uid}/hosts/${encodeURIComponent(HOST)}`;
  // показы по страницам за последние ~2 недели
  const body = (date) => ({ offset: 0, limit: 500, device_type_indicator: 'ALL', text_indicator: 'URL', region_ids: [], filters: {}, sort_by_date: { date, statistic_field: 'IMPRESSIONS', by: 'DESC' } });
  let data = await api(`${base}/query-analytics/list`, body(new Date(Date.now() - 5 * DAY).toISOString().slice(0, 10)));
  const last = data.error_code === 'RESTRICTIONS_VIOLATED' && /(\d{4}-\d\d-\d\d)\)?\s*$/.exec(data.error_message || '');
  if (last) data = await api(`${base}/query-analytics/list`, body(last[1]));
  if (data.error_code) throw new Error(`Вебмастер: ${data.error_message}`);
  const shows = {};
  (data.text_indicator_to_statistics || []).forEach((t) => {
    shows[t.text_indicator.value] = Math.round(t.statistics.filter((s) => s.field === 'IMPRESSIONS').reduce((a, s) => a + s.value, 0));
  });
  // страницы в поиске
  const indexed = [];
  for (let offset = 0; offset < 2000; offset += 100) {
    const r = await api(`${base}/search-urls/in-search/samples?offset=${offset}&limit=100`);
    (r.samples || []).forEach((s) => indexed.push(s.url.replace(SITE, '')));
    if (!r.samples || r.samples.length < 100) break;
  }
  return { shows, indexed };
}

// Посадочные страницы, которые ревизор вправе трогать (главные, статьи, контакты — нет)
function candidates() {
  return opt.landingSlugs(); // Map url → slug, без noindex и склеенных
}

function title(slug) {
  try {
    const html = fs.readFileSync(path.join(ROOT, 'prototype', slug, 'index.html'), 'utf8');
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html);
    return (h1 ? h1[1] : (/<title>([^<|—]*)/.exec(html) || [])[1] || slug).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  } catch (e) { return slug; }
}

function classify(hist, url) {
  const born = hist.born[url] || today();
  const snaps = hist.snapshots.filter((s) => days(s.date, today()) <= DEAD_SPAN + 7);
  const span = snaps.length ? days(snaps[0].date, snaps[snaps.length - 1].date) + 14 : 0; // снимок покрывает 2 недели
  const total = snaps.reduce((a, s) => a + (s.shows[url] || 0), 0);
  if (days(born, today()) < MIN_AGE) return 'young';
  const lastSnap = hist.snapshots[hist.snapshots.length - 1];
  if (!total && lastSnap && !lastSnap.indexed.includes(url)) return 'dead'; // Яндекс не взял её в поиск за 3+ месяца
  if (span < DEAD_SPAN) return total ? 'alive' : 'watch'; // статистики пока мало
  return total ? 'alive' : 'dead';
}

async function run() {
  const hist = readJson(HISTORY, { born: {}, snapshots: [] });
  const report = { date: today(), alive: 0, dead: [], watch: 0, revived: [], hidden: [], skipped: '' };
  const pages = candidates();
  const { shows, indexed } = await webmaster();
  const total = Object.values(shows).reduce((a, b) => a + b, 0);
  const prev = hist.snapshots.map((s) => s.total).sort((a, b) => a - b);
  const median = prev.length ? prev[Math.floor(prev.length / 2)] : 0;
  const prevIdx = hist.snapshots.length ? hist.snapshots[hist.snapshots.length - 1].indexed.length : 0;
  const glitch = (prev.length >= 2 && total < median * 0.5) || indexed.length < Math.max(50, prevIdx * 0.6);
  hist.snapshots = hist.snapshots.filter((s) => s.date !== today());
  if (!glitch) hist.snapshots.push({ date: today(), total, shows, indexed });
  hist.snapshots = hist.snapshots.slice(-30);
  for (const url of pages.keys()) if (!hist.born[url]) hist.born[url] = today();

  const boost = readJson(BOOST, {});
  const noindex = readJson(NOINDEX, []);
  const status = {};
  for (const [url] of pages) {
    status[url] = classify(hist, url);
    if (status[url] === 'alive') report.alive++;
    if (status[url] === 'watch') report.watch++;
    if (status[url] === 'dead') report.dead.push(url);
  }

  if (glitch) {
    report.skipped = `Яндекс отдал мало данных (${total} показов, ${indexed.length} страниц в поиске) — похоже на сбой статистики, страницы не трогаю`;
  } else {
    const now = Date.now();
    // 3. Оживлённые и всё равно спящие — закрываем от поиска
    const hide = report.dead.filter((url) => {
      const b = boost[pages.get(url)];
      return !KEEP.has(url) && b && b.revive && days(b.updated, today()) >= REVIVE_WAIT;
    }).slice(0, PER_WEEK);
    hide.forEach((url) => { noindex.push(url); report.hidden.push({ url, title: title(pages.get(url)) }); });
    // 2. Спящие без оживления — дописываем раздел по теме
    const toRevive = report.dead.filter((url) => !hide.includes(url) && !(boost[pages.get(url)] || {}).revive).slice(0, REVIVE_PER_WEEK);
    for (const url of toRevive) {
      const slug = pages.get(url);
      const t = title(slug);
      try {
        const block = await opt.boostBlock({
          url, slug, queries: [{ text: t, position: '—', shows: 0 }],
          note: `Страница ${SITE}${url} («${t}») давно на сайте, но Яндекс её почти не показывает: текст слишком общий и похож на другие страницы сайта. Тема страницы: «${t}».`,
        }, now);
        if (block.paras.length < 2 || block.faq.length < 2) throw new Error('слишком короткий блок');
        boost[slug] = { ...block, queries: [], revive: true };
        report.revived.push({ url, title: t, h2: block.h2 });
        console.log(`✓ оживлена ${url}: ${block.h2}`);
      } catch (e) {
        console.log(`✗ ${url}: ${e.message}`);
      }
    }
  }

  fs.writeFileSync(HISTORY, JSON.stringify(hist) + '\n');
  const changed = report.revived.length || report.hidden.length;
  if (report.revived.length) fs.writeFileSync(BOOST, JSON.stringify(boost, null, 2) + '\n');
  if (report.hidden.length) fs.writeFileSync(NOINDEX, JSON.stringify(noindex, null, 2) + '\n');
  if (changed) execFileSync(process.execPath, [path.join(ROOT, 'generator', 'generate.js')], { stdio: 'inherit', env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report));
  if (process.env.GITHUB_OUTPUT && changed) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=true\nurls=${report.revived.map((r) => SITE + r.url).join(' ')}\n`);
  }
  console.log(`живых ${report.alive}, спящих ${report.dead.length}, копим статистику ${report.watch}`);
  return report;
}

// Строки для еженедельного отчёта владельцу
function summary() {
  const r = readJson(OUT, null);
  if (!r) return '';
  const lines = [`Показываются в Яндексе: ${r.alive} стр., спят (Яндекс их не показывает): ${r.dead.length}${r.watch ? `, ещё смотрю: ${r.watch}` : ''}`];
  if (r.skipped) lines.push(r.skipped);
  r.revived.forEach((p) => lines.push(`✏️ Дописан раздел «${p.h2}» — ${SITE}${p.url}`));
  r.hidden.forEach((p) => lines.push(`🙈 Скрыта из поиска (2 месяца после доработки без показов): «${p.title}» — страница осталась на сайте`));
  return `\n\n🧹 Ревизор страниц:\n${lines.join('\n')}`;
}

if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });

module.exports = { run, summary, classify };
