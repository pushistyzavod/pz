// Сторож: дважды в день проверяет, что сайт работает и заявки доходят, и пишет владельцу
// в Telegram только когда что-то не так.
// — страницы открываются, формы на месте, главная не закрыта от поиска;
// — сервер и база живы (/api/health), robots.txt не закрывает сайт, карта сайта цела,
//   выборочные страницы из неё открываются; сертификат HTTPS не истекает;
// — заявки: каждая сохранённая ушла письмом, нет ошибок почты и базы (журнал сервера
//   за сутки, его собирает workflow в SERVER_REPORT); подозрительно много «спама»;
// — Яндекс Вебмастер не видит на сайте критичных проблем.
// Запуск: node bot/watchdog.js (в .github/workflows/watchdog.yml)
const fs = require('fs');
const tls = require('tls');

const SITE = 'https://pushistyzavod.ru';
const PAGES = ['/', '/soft-toys/', '/pvc-figures/', '/igrushki-po-foto/', '/kontakty/', '/news/'];

async function get(url, tries = 2) {
  for (let i = 0; i < tries; i++) {
    const t0 = Date.now();
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'pz-watchdog' } });
      return { status: r.status, text: await r.text(), ms: Date.now() - t0 };
    } catch (e) {
      if (i === tries - 1) return { status: 0, text: '', ms: Date.now() - t0, error: e.message };
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

async function checkSite(problems) {
  for (const p of PAGES) {
    const r = await get(SITE + p);
    if (r.status !== 200) { problems.push(`страница ${p} не открывается (${r.status || r.error})`); continue; }
    if (r.ms > 8000) problems.push(`страница ${p} открывается очень медленно — ${Math.round(r.ms / 1000)} сек`);
    if (p !== '/news/' && !/<form/i.test(r.text)) problems.push(`на странице ${p} пропала форма заявки`);
    if (/<meta[^>]+name="robots"[^>]+noindex/i.test(r.text)) problems.push(`страница ${p} закрыта от поиска (noindex)`);
    if (p === '/') {
      const js = (r.text.match(/src="(\/prototype\/js\/site\.js[^"]*)"/) || [])[1];
      const s = js && await get(SITE + js);
      if (!s || s.status !== 200 || !s.text.includes('/api/form')) problems.push('не загружается скрипт форм site.js — заявки не отправляются');
    }
  }
  const h = await get(`${SITE}/api/health`);
  let health = {};
  try { health = JSON.parse(h.text); } catch (e) {}
  if (health.status !== 'ok') problems.push(`сервер заявок не отвечает (/api/health: ${h.status || h.error})`);
  else if (!health.mongo) problems.push('база заявок (MongoDB) недоступна — заявки не сохраняются в CRM');

  const robots = await get(`${SITE}/robots.txt`);
  if (robots.status !== 200) problems.push('robots.txt не открывается');
  else {
    // группы «User-agent: …» для всех роботов и для Яндекса не должны содержать «Disallow: /»
    const groups = robots.text.split(/(?=^User-agent:)/im).filter((g) => /^User-agent:\s*(\*|Yandex)\s*$/im.test(g));
    if (groups.some((g) => /^Disallow:\s*\/\s*$/im.test(g))) problems.push('robots.txt закрывает весь сайт от поиска');
  }

  const map = await get(`${SITE}/sitemap.xml`);
  const urls = [...map.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (map.status !== 200 || urls.length < 150) problems.push(`карта сайта повреждена: ${map.status !== 200 ? 'не открывается' : `только ${urls.length} адресов`}`);
  const sample = urls.sort(() => Math.random() - 0.5).slice(0, 25);
  const broken = [];
  for (const u of sample) { const r = await get(u, 1); if (r.status !== 200) broken.push(`${u.replace(SITE, '')} (${r.status || 'нет ответа'})`); }
  if (broken.length) problems.push(`не открываются страницы из карты сайта: ${broken.slice(0, 5).join(', ')}`);
}

function certDays() {
  return new Promise((resolve) => {
    const s = tls.connect(443, 'pushistyzavod.ru', { servername: 'pushistyzavod.ru', timeout: 20000 }, () => {
      const c = s.getPeerCertificate();
      s.end();
      resolve(c && c.valid_to ? Math.floor((new Date(c.valid_to) - Date.now()) / 864e5) : null);
    });
    s.on('error', () => resolve(null));
    s.on('timeout', () => { s.destroy(); resolve(null); });
  });
}

// Журнал сервера: строки «<unix-время> <текст>» за 48 часов, потом статус служб и диск
function checkServer(problems, notes) {
  const file = process.env.SERVER_REPORT;
  if (!file || !fs.existsSync(file)) { problems.push('не удалось получить журнал сервера — проверка заявок пропущена'); return; }
  const [log, tail = ''] = fs.readFileSync(file, 'utf8').split('\n---\n');
  const day = Date.now() / 1000 - 86400;
  const lines = log.split('\n').filter(Boolean).map((l) => ({ t: parseFloat(l), s: l.replace(/^\S+\s+/, '') }));
  const last24 = lines.filter((l) => l.t >= day);
  const n = (list, re) => list.filter((l) => re.test(l.s)).length;
  const saved = n(last24, /Form submission saved|Заявка сохранена в файл/);
  const sent = n(last24, /Заявка отправлена/);
  const mailErr = n(last24, /Ошибка отправки письма|SMTP не настроен/);
  const spam = n(last24, /Спам отсеян/);
  if (mailErr) problems.push(`письма о заявках не уходят на почту: ${mailErr} ошибок за сутки — смотрите заявки в CRM`);
  else if (sent < saved) problems.push(`за сутки сохранено ${saved} заявок, а писем ушло ${sent}`);
  if (n(last24, /Заявка сохранена в файл/)) problems.push('база недоступна — заявки сохраняются только в резервный файл на сервере');
  if (n(last24, /Form error/)) problems.push(`ошибки при приёме заявок: ${n(last24, /Form error/)} за сутки`);
  if (spam >= 5) problems.push(`антиспам отсеял ${spam} заявок за сутки — проверьте, не отсеивает ли он клиентов`);
  // напоминание без поломки — только в утренней проверке, чтобы не писать дважды в день
  if (!n(lines, /Form submission saved|Заявка сохранена в файл/) && new Date().getUTCHours() < 10) notes.push('за 48 часов не было ни одной заявки с сайта — формы работают, но стоит проверить рекламу');
  const services = tail.match(/^(active|inactive|failed|activating|unknown)$/gm) || [];
  if (services.some((s) => s !== 'active')) problems.push(`на сервере остановлена служба сайта (${services.join(', ')})`);
  const disk = parseInt((tail.match(/(\d+)%/) || [])[1], 10);
  if (disk >= 90) problems.push(`диск сервера заполнен на ${disk}%`);
  return { saved, sent };
}

async function checkYandex(problems) {
  const token = process.env.YANDEX_WEBMASTER_TOKEN;
  if (!token) return;
  try {
    const api = (u) => fetch(`https://api.webmaster.yandex.net/v4${u}`, { headers: { Authorization: `OAuth ${token}` }, signal: AbortSignal.timeout(30000) }).then((r) => r.json());
    const { user_id: uid } = await api('/user');
    const d = await api(`/user/${uid}/hosts/${encodeURIComponent('https:pushistyzavod.ru:443')}/diagnostics`);
    const bad = Object.entries(d.problems || {}).filter(([, p]) => p.state === 'PRESENT' && ['FATAL', 'CRITICAL'].includes(p.severity)).map(([k]) => k);
    if (bad.length) problems.push(`Яндекс Вебмастер видит критичные проблемы сайта: ${bad.join(', ')}`);
  } catch (e) { /* Вебмастер недоступен — не повод будить владельца */ }
}

async function main() {
  const problems = [];
  const notes = [];
  await checkSite(problems);
  const days = await certDays();
  if (days !== null && days < 15) problems.push(`сертификат HTTPS истекает через ${days} дн. — сайт начнёт показывать предупреждение`);
  const leads = checkServer(problems, notes);
  await checkYandex(problems);
  console.log({ problems, notes, leads, certDays: days });
  if (!problems.length && !notes.length) return;
  const owner = String(process.env.TELEGRAM_ALLOWED_IDS || '').split(/[\s,;]+/).filter(Boolean)[0];
  const text = (problems.length ? `🚨 Сторож: на сайте проблема\n\n${problems.map((p) => `• ${p}`).join('\n')}` : '👀 Сторож')
    + (notes.length ? `\n\n${notes.map((p) => `• ${p}`).join('\n')}` : '')
    + (problems.length ? '\n\nНапишите Claude — он разберётся.' : '');
  await require('./telegram').sendMessage(owner, text);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
