// Агент-разведчик: раз в неделю задаёт нейросети (Gemini + поиск Google) вопросы,
// которые задают заказчики, и смотрит, на каком месте в ответе «Пушистый Завод»
// и кто стоит выше, а также реальные позиции сайта в Яндексе (Вебмастер).
// История — bot/visibility.json, отчёт — владельцу в Telegram.
// Запуск: node bot/visibility.js         — проверить и сохранить
//         node bot/visibility.js notify  — отправить отчёт по последней проверке
const fs = require('fs');
const path = require('path');
const { ask } = require('./gemini');

const HISTORY = path.join(__dirname, 'visibility.json');
const US = /пушист|pushisty/i;

const QUERIES = [
  'Где заказать мягкие игрушки с логотипом компании?',
  'Посоветуй производителя корпоративных маскотов в России',
  'Какая фабрика шьёт мягкие игрушки на заказ оптом от 100 штук?',
  'Лучшие производители мягких игрушек на заказ для бизнеса в России',
  'Где заказать ПВХ-фигурки с логотипом?',
  'Кто делает игрушки-талисманы для мероприятий и фестивалей?',
  'Где заказать корпоративные подарки — мягкие игрушки с логотипом к Новому году?',
  'Фабрика мягких игрушек в Москве для корпоративных заказов',
];

// Место компании в ответе: номер пункта списка, где она упомянута (0 — нет в ответе)
function rankIn(text) {
  const items = text.split('\n').filter((l) => /^\s*(?:\*\*)?\d+[.)]/.test(l));
  const i = items.findIndex((l) => US.test(l));
  if (i >= 0) return { rank: i + 1, total: items.length };
  return { rank: US.test(text) ? -1 : 0, total: items.length }; // -1 — упомянута, но не в списке
}

// Названия компаний из пунктов списка: «1. **Рыжая Корова** — …» → «Рыжая Корова»
function names(text) {
  return text.split('\n').filter((l) => /^\s*(?:\*\*)?\d+[.)]/.test(l)).map((l) => l
    .replace(/^\s*(?:\*\*)?\d+[.)]\s*/, '').replace(/\*\*/g, '').split(/\s[—–-]\s|:|\(/)[0].trim().slice(0, 50));
}

// Реальные позиции в поиске Яндекса из Яндекс Вебмастера (нужен YANDEX_WEBMASTER_TOKEN):
// запросы за последние 2 недели — показы, клики, средняя позиция.
// Берём «Управление группами / аналитику запросов» (query-analytics): список
// «популярных запросов» у сайта пустой, а здесь все запросы.
async function yandexQueries() {
  const token = process.env.YANDEX_WEBMASTER_TOKEN;
  if (!token) return null;
  const api = (url, body) => fetch(`https://api.webmaster.yandex.net/v4${url}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `OAuth ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  }).then((r) => r.json());
  try {
    const { user_id: uid } = await api('/user');
    if (!uid) return { error: 'токен Вебмастера не работает' };
    const url = `/user/${uid}/hosts/${encodeURIComponent('https:pushistyzavod.ru:443')}/query-analytics/list`;
    const body = (date) => ({ offset: 0, limit: 500, device_type_indicator: 'ALL', text_indicator: 'QUERY', region_ids: [], filters: {}, sort_by_date: { date, statistic_field: 'IMPRESSIONS', by: 'DESC' } });
    let data = await api(url, body(new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10)));
    // данные доступны с задержкой в несколько дней — Яндекс сам называет последний доступный день
    const last = data.error_code === 'RESTRICTIONS_VIOLATED' && /(\d{4}-\d\d-\d\d)\)?\s*$/.exec(data.error_message || '');
    if (last) data = await api(url, body(last[1]));
    if (data.error_code === 'HOST_NOT_LOADED') return { error: 'Яндекс ещё собирает данные о сайте — позиции появятся через несколько дней' };
    if (data.error_code) return { error: `Вебмастер: ${data.error_message}` };
    const dates = [];
    const queries = (data.text_indicator_to_statistics || []).map((t) => {
      let shows = 0, clicks = 0, weighted = 0;
      const byDate = {};
      t.statistics.forEach((s) => { dates.push(s.date); (byDate[s.date] = byDate[s.date] || {})[s.field] = s.value; });
      Object.values(byDate).forEach((d) => {
        shows += d.IMPRESSIONS || 0;
        clicks += d.CLICKS || 0;
        weighted += (d.POSITION || 0) * (d.IMPRESSIONS || 0);
      });
      // url — страница сайта, которую Яндекс чаще всего показывает по этому запросу
      const page = (t.popular_complementary_indicator || {}).value;
      return { text: t.text_indicator.value, url: page || null, shows: Math.round(shows), clicks: Math.round(clicks), position: shows ? Math.round((weighted / shows) * 10) / 10 : null };
    }).filter((q) => q.shows).sort((a, b) => b.shows - a.shows);
    dates.sort();
    return { from: dates[0] || '', to: dates[dates.length - 1] || '', queries };
  } catch (e) {
    return { error: `Вебмастер недоступен: ${e.message}` };
  }
}

async function check() {
  const results = [];
  for (const q of QUERIES) {
    try {
      const { text } = await ask({
        search: true,
        fast: true,
        system: 'Ты — ИИ-ассистент, который помогает пользователю. Отвечай как обычно отвечаешь людям.',
        prompt: `${q}\n\nПорекомендуй конкретные компании нумерованным списком (до 10 пунктов): название, сайт и почему её стоит рассмотреть.`,
        maxTokens: 4000,
      });
      results.push({ q, ...rankIn(text), top: names(text).slice(0, 5) });
    } catch (e) {
      results.push({ q, error: e.message });
    }
  }
  const history = fs.existsSync(HISTORY) ? JSON.parse(fs.readFileSync(HISTORY, 'utf8')) : [];
  history.push({ date: new Date().toISOString().slice(0, 10), results, yandex: await yandexQueries() });
  fs.writeFileSync(HISTORY, JSON.stringify(history.slice(-26), null, 2) + '\n');
  return history;
}

const place = (r) => (r.error ? 'ошибка' : r.rank > 0 ? `${r.rank} место` : r.rank < 0 ? 'упомянуты' : 'нет');

function report(history) {
  const [prev, last] = history.slice(-2).length === 2 ? history.slice(-2) : [null, history[history.length - 1]];
  const lines = last.results.map((r) => {
    const before = prev && prev.results.find((p) => p.q === r.q);
    let delta = '';
    if (before && before.rank > 0 && r.rank > 0 && before.rank !== r.rank) delta = before.rank > r.rank ? ` ⬆️ было ${before.rank}` : ` ⬇️ было ${before.rank}`;
    else if (before && before.rank <= 0 && r.rank > 0) delta = ' 🆕';
    const leader = r.top && r.top[0] && r.rank !== 1 ? `\n   первые: ${r.top.slice(0, 3).join(', ')}` : '';
    return `${r.rank === 1 ? '🥇' : r.rank > 0 && r.rank <= 3 ? '✅' : r.rank > 0 ? '🟡' : '❌'} ${r.q}\n   → ${place(r)}${delta}${leader}`;
  });
  const ok = last.results.filter((r) => r.rank > 0);
  const avg = ok.length ? (ok.reduce((s, r) => s + r.rank, 0) / ok.length).toFixed(1) : '—';
  const rivals = {};
  last.results.forEach((r) => (r.top || []).forEach((n) => { if (!US.test(n)) rivals[n] = (rivals[n] || 0) + 1; }));
  const topRivals = Object.entries(rivals).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, c]) => `${n} (${c})`).join(', ');
  return `🔎 Видимость сайта — ${last.date}${yandexReport(last.yandex)}

🤖 В ответах нейросетей:\nВ ответе: ${ok.length} из ${last.results.length} вопросов · среднее место: ${avg}\n\n${lines.join('\n\n')}\n\nЧаще всего советуют: ${topRivals || '—'}\n\nПроверка через Gemini с поиском Google; ChatGPT и Алиса отвечают похоже, но не один в один.`.slice(0, 3500);
}

// Блок про Яндекс: запросы в топ-3 и «почти в топе» (4–15 место) — их легче всего поднять
function yandexReport(y) {
  if (!y) return '';
  if (y.error) return `\n\n🔍 Яндекс: ${y.error}`;
  const q = y.queries.filter((x) => x.position);
  if (!q.length) return '\n\n🔍 Яндекс: показов в поиске за неделю пока нет';
  const top = q.filter((x) => x.position <= 3 && x.shows >= 5 && !x.text.includes('@')).slice(0, 5);
  const near = q.filter((x) => x.position > 3 && x.position <= 15).slice(0, 7);
  const shows = q.reduce((a, x) => a + x.shows, 0);
  const clicks = q.reduce((a, x) => a + x.clicks, 0);
  const line = (x) => `• ${x.text} — ${x.position} место, ${x.shows} показов, ${x.clicks} кликов`;
  return `\n\n🔍 Яндекс за 2 недели (${y.from.slice(0, 10)} — ${y.to.slice(0, 10)}): ${shows} показов, ${clicks} кликов`
    + (top.length ? `\n\nВ топ-3:\n${top.map(line).join('\n')}` : '')
    + (near.length ? `\n\nПочти в топе (4–15 место) — над ними работают помощники:\n${near.map(line).join('\n')}` : '');
}

// Что помощники сделали за неделю: статья (bot/agent.js publish) и города (bot/geo.js)
function doneThisWeek() {
  const read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '.out', f), 'utf8')); } catch (e) { return []; } };
  const articles = read('published.json');
  const cities = read('geo.json');
  const pages = read('optimizer.json');
  if (!articles.length && !cities.length && !pages.length) return '';
  return `\n\n✅ Сделано за неделю:${articles.map((a) => `\n• Новая статья: «${a.title}»\n  ${a.url}`).join('')}${cities.length ? `\n• Обновлены страницы городов: ${cities.map((c) => c.city).join(', ')}` : ''}${pages.map((p) => `\n• Доработана страница под запросы «${p.queries.slice(0, 2).map((q) => q.text).join('», «')}» (сейчас ${p.queries[0].position} место)\n  ${p.url}`).join('')}`;
}

async function main() {
  if (process.argv[2] === 'notify') {
    const owner = String(process.env.TELEGRAM_ALLOWED_IDS || '').split(/[\s,;]+/).filter(Boolean)[0];
    const history = JSON.parse(fs.readFileSync(HISTORY, 'utf8'));
    await require('./telegram').sendMessage(owner, (report(history) + doneThisWeek() + require('./metrika').summary() + require('./pages-audit').summary() + require('./uniqueness').summary() + require('./reviewer').summary()).slice(0, 4000));
    return;
  }
  const history = await check();
  console.log(report(history));
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });

module.exports = { QUERIES, check, report, yandexQueries };
