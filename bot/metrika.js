// Аналитик Метрики: раз в неделю смотрит, откуда приходят посетители, на каких страницах оставляют
// заявки, а с каких уходят ни с чем. Самую слабую страницу из поиска дорабатывает (через оптимизатор:
// раздел и вопросы-ответы под то, что люди ищут), владельцу — короткий вывод в недельном отчёте.
// Заявка = отправка формы, переход в мессенджер или клик по телефону (цели Метрики).
// Токен: YANDEX_METRIKA_TOKEN или тот же токен Вебмастера (у приложения есть доступ metrika:read).
// Запуск: node bot/metrika.js
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const opt = require('./optimizer');

const ROOT = path.join(__dirname, '..');
const COUNTER = 95445006;
const GOALS = { form: 593514983, messenger: 324131315, phone: 313764868 };
const HISTORY = path.join(__dirname, 'metrika.json');
const BOOST = path.join(ROOT, 'generator', 'data', 'seo-boost.json');
const OUT = path.join(__dirname, '.out', 'metrika.json');
const VIS = path.join(__dirname, 'visibility.json');
const SITE = 'https://pushistyzavod.ru';
const REST_DAYS = 28;
const MIN_VISITS = 25; // меньше — статистика случайная
const CORE = { '/': 'index', '/soft-toys/': 'soft-toys', '/pvc-figures/': 'pvc-figures' };

const SOURCES = { organic: 'Поиск', ad: 'Реклама', direct: 'Прямые заходы', referral: 'Ссылки с сайтов', social: 'Соцсети' };
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);

async function stat(params) {
  const token = process.env.YANDEX_METRIKA_TOKEN || process.env.YANDEX_WEBMASTER_TOKEN;
  if (!token) throw new Error('нет токена Метрики');
  const metrics = ['ym:s:visits', 'ym:s:bounceRate', 'ym:s:avgVisitDurationSeconds', ...Object.values(GOALS).map((g) => `ym:s:goal${g}reaches`)].join(',');
  const q = new URLSearchParams({ ids: COUNTER, metrics, date1: '28daysAgo', date2: 'yesterday', limit: 100, accuracy: 'full', ...params });
  const r = await fetch(`https://api-metrika.yandex.net/stat/v1/data?${q}`, { headers: { Authorization: `OAuth ${token}` }, signal: AbortSignal.timeout(60000) }).then((x) => x.json());
  if (r.errors) throw new Error(`Метрика: ${r.message || r.errors[0].message}`);
  return r.data.map((row) => {
    const [visits, bounce, time, form, messenger, phone] = row.metrics;
    return { key: row.dimensions[0].id || row.dimensions[0].name, name: row.dimensions[0].name, visits, bounce, time, form, messenger, phone, leads: form + messenger + phone };
  });
}

async function collect() {
  const sources = await stat({ dimensions: 'ym:s:lastsignTrafficSource' });
  const devices = await stat({ dimensions: 'ym:s:deviceCategory' });
  const organic = await stat({ dimensions: 'ym:s:startURLPath', filters: "ym:s:lastsignTrafficSource=='organic'", sort: '-ym:s:visits' });
  const pages = await stat({ dimensions: 'ym:s:startURLPath', sort: '-ym:s:visits' });
  const sum = (rows, k) => rows.reduce((a, r) => a + r[k], 0);
  return {
    date: new Date().toISOString().slice(0, 10),
    total: { visits: sum(sources, 'visits'), form: sum(sources, 'form'), messenger: sum(sources, 'messenger'), phone: sum(sources, 'phone'), leads: sum(sources, 'leads') },
    sources: sources.map((s) => ({ key: s.key, visits: s.visits, bounce: Math.round(s.bounce), leads: s.leads, form: s.form })),
    devices: devices.map((d) => ({ key: d.key, visits: d.visits, bounce: Math.round(d.bounce), form: d.form, messenger: d.messenger, phone: d.phone })),
    organic: organic.map((p) => ({ url: p.name, visits: p.visits, bounce: Math.round(p.bounce), time: Math.round(p.time), leads: p.leads })),
    pages: pages.slice(0, 30).map((p) => ({ url: p.name, visits: p.visits, bounce: Math.round(p.bounce), time: Math.round(p.time), leads: p.leads })),
  };
}

// Слабые страницы из поиска: люди приходят, но уходят быстрее и реже оставляют заявку, чем в среднем
function weakPages(snap) {
  const slugs = opt.landingSlugs();
  const rows = snap.organic.filter((p) => p.visits >= MIN_VISITS && (CORE[p.url] || slugs.has(p.url)));
  const visits = snap.organic.reduce((a, p) => a + p.visits, 0);
  const leads = snap.organic.reduce((a, p) => a + p.leads, 0);
  const avgConv = leads / Math.max(visits, 1);
  return rows
    .map((p) => ({ ...p, conv: p.leads / p.visits, lost: Math.round(p.visits * avgConv - p.leads) }))
    .filter((p) => p.conv < avgConv * 0.6 || p.bounce >= 45)
    .sort((a, b) => b.lost - a.lost);
}

function queriesFor(url) {
  const hist = readJson(VIS, []);
  const y = (hist[hist.length - 1] || {}).yandex || {};
  return (y.queries || []).filter((q) => q.url && q.url.replace(SITE, '') === url).slice(0, 12);
}

async function improve(page, boost) {
  const slugs = opt.landingSlugs();
  const slug = CORE[page.url] || slugs.get(page.url);
  if (!slug) return null;
  const prev = boost[slug];
  if (prev && Date.now() - new Date(prev.updated).getTime() < REST_DAYS * 864e5) return null; // недавно дорабатывали — ждём эффекта
  const queries = queriesFor(page.url);
  const note = `Страница ${SITE}${page.url}: за 4 недели из поиска пришли ${page.visits} человек, ${page.bounce}% ушли сразу, в среднем провели на странице ${page.time} с, заявок и обращений — ${page.leads}. Это хуже, чем на других страницах сайта: люди не находят то, что искали.
${queries.length ? `По каким запросам приходят (запрос — место — показов):\n${queries.map((q) => `- ${q.text} — ${q.position} — ${q.shows}`).join('\n')}` : ''}
Напиши раздел, который сразу отвечает на вопросы этих людей и объясняет, что делать дальше: что прислать, что будет после заявки, какие сроки.`;
  const block = await opt.boostBlock({ url: page.url, slug, core: !!CORE[page.url], queries: queries.length ? queries : [{ text: page.url, position: '—', shows: 0 }], note }, Date.now());
  if (block.paras.length < 2 || block.faq.length < 2) throw new Error('слишком короткий блок');
  boost[slug] = { ...block, queries: queries.slice(0, 5).map((q) => ({ text: q.text, position: q.position })), metrika: true };
  return block;
}

async function run() {
  const history = readJson(HISTORY, []);
  const snap = await collect();
  const report = { snap, prev: history[history.length - 1] || null, weak: weakPages(snap).slice(0, 3), improved: [] };
  const boost = readJson(BOOST, {});
  for (const page of report.weak) {
    try {
      const block = await improve(page, boost);
      if (!block) continue;
      report.improved.push({ url: page.url, h2: block.h2 });
      console.log(`✓ доработана ${page.url}: ${block.h2}`);
      break; // одна страница в неделю
    } catch (e) {
      console.log(`✗ ${page.url}: ${e.message}`);
    }
  }
  history.push(snap);
  fs.writeFileSync(HISTORY, JSON.stringify(history.slice(-26)) + '\n');
  if (report.improved.length) {
    fs.writeFileSync(BOOST, JSON.stringify(boost, null, 2) + '\n');
    execFileSync(process.execPath, [path.join(ROOT, 'generator', 'generate.js')], { stdio: 'inherit', env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=true\nurls=${report.improved.map((p) => SITE + p.url).join(' ')}\n`);
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report));
  console.log(summary());
  return report;
}

// Раздел недельного отчёта владельцу
function summary() {
  const r = readJson(OUT, null);
  if (!r) return '';
  const { snap: s, prev: p } = r;
  const diff = (a, b) => (b ? ` (${a >= b ? '+' : ''}${Math.round(((a - b) / b) * 100)}% к прошлой неделе)` : '');
  const src = s.sources.filter((x) => SOURCES[x.key] && x.visits >= 10)
    .map((x) => `• ${SOURCES[x.key]}: ${x.visits} визитов → ${x.leads} обращений (${pct(x.leads, x.visits)}%), заявок с формы ${x.form}`);
  const mob = s.devices.find((d) => d.key === 'mobile');
  const pc = s.devices.find((d) => d.key === 'desktop');
  const lines = [
    `За 4 недели: ${s.total.visits} визитов${diff(s.total.visits, p && p.total.visits)}, обращений ${s.total.leads}${diff(s.total.leads, p && p.total.leads)}: форм ${s.total.form}, мессенджеров ${s.total.messenger}, звонков ${s.total.phone}`,
    ...src,
  ];
  if (mob && pc) lines.push(`• Телефоны: форма ${pct(mob.form, mob.visits)}%, мессенджер ${pct(mob.messenger, mob.visits)}% · компьютеры: форма ${pct(pc.form, pc.visits)}%`);
  const best = [...s.organic].filter((x) => x.leads).sort((a, b) => b.leads - a.leads).slice(0, 3);
  if (best.length) lines.push(`Лучше всего из поиска: ${best.map((x) => `${x.url} (${x.leads} обращ. из ${x.visits})`).join(', ')}`);
  if (r.weak.length) lines.push(`Слабые страницы из поиска: ${r.weak.map((x) => `${x.url} — ${x.visits} визитов, отказы ${x.bounce}%, обращений ${x.leads}`).join('; ')}`);
  r.improved.forEach((x) => lines.push(`✏️ Доработана ${SITE}${x.url}: раздел «${x.h2}»`));
  return `\n\n📊 Метрика:\n${lines.join('\n')}`;
}

if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });

module.exports = { run, summary, weakPages };
