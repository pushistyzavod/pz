// Гео-агент: раз в неделю обновляет 3 страницы городов (/igrushki-kazan/ и т.п.)
// свежим местным блоком — ближайшие события, праздники и выставки города как поводы
// для корпоративных игрушек — и парой местных вопросов-ответов.
// Яндекс выше ставит регулярно обновляемые страницы с местным содержанием,
// а нейросети цитируют их по запросам с городом.
// Города по очереди: сначала те, по которым Яндекс показывает нас на 4–20 месте
// (данные Вебмастера из bot/visibility.json), затем давно не обновлявшиеся.
// Запуск: node bot/geo.js — обновить, пересобрать сайт; node bot/geo.js notify — отчёт владельцу
const fs = require('fs');
const path = require('path');
const { ask, parseJson } = require('./gemini');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'generator', 'data', 'geo-boost.json');
const LAST = path.join(__dirname, '.out', 'geo.json');
const PER_WEEK = 3;
const SITE = 'https://pushistyzavod.ru';

// Текст от модели — в простой текст для шаблона
const plain = (s) => String(s || '').replace(/[<>]/g, '').replace(/"([^"]*)"/g, '«$1»').replace(/"/g, '').replace(/\s+/g, ' ').trim();

function pickCities(boost) {
  const cities = require('../generator/data/cities');
  const noindex = new Set(require('../generator/data/noindex.json'));
  const live = cities.filter((c) => !noindex.has(c.url));
  // запросы Яндекса с названием города, где мы почти в топе
  const history = fs.existsSync(path.join(__dirname, 'visibility.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'visibility.json'), 'utf8')) : [];
  const y = (history[history.length - 1] || {}).yandex;
  const near = y && y.queries ? y.queries.filter((q) => q.position > 3 && q.position <= 20) : [];
  const stem = (word) => word.toLowerCase().replace(/[аеёиоуыэюя]+$/, '').slice(0, 6);
  const score = (c) => near.filter((q) => q.text.toLowerCase().includes(stem(c.city))).reduce((a, q) => a + q.shows, 0);
  const age = (c) => (boost[c.slug] ? new Date(boost[c.slug].updated).getTime() : 0);
  // порядок в cities.js — по величине города; при равенстве оставляем его
  return live.map((c, i) => ({ c, i, s: score(c), a: age(c) }))
    .sort((x, z) => (z.s - x.s) || (x.a - z.a) || (x.i - z.i))
    .slice(0, PER_WEEK).map((x) => x.c);
}

async function localBlock(city, now) {
  const month = now.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
  const research = await ask({
    search: true,
    maxTokens: 8000,
    system: 'Ты — исследователь деловой жизни российских городов. Только проверяемые факты из официальных сайтов города, региональных СМИ и организаторов событий. Не выдумываешь.',
    prompt: `Город: ${city.city}. Сегодня ${now.toISOString().slice(0, 10)}.
Найди, что будет в ${city.cityPrep} в ближайшие 3 месяца и что важно для компаний, которые заказывают корпоративные подарки, мерч и талисманы: городские и региональные праздники с датами, фестивали, форумы, выставки, спортивные события, крупные корпоративные даты (юбилеи крупных работодателей), новогодние и сезонные события. Для каждого — дата и источник.`,
  });
  const { text } = await ask({
    fast: true,
    maxTokens: 6000,
    system: 'Ты пишешь местный блок для страницы фабрики «Пушистый Завод» (мягкие игрушки, маскоты, ПВХ-фигурки с логотипом для бизнеса, тираж от 100 шт, макет 2–4 дня, образец ~10 дней, тираж 3–6 недель, доставка по России). Пиши по-русски, просто и по делу.',
    schema: {
      type: 'OBJECT',
      properties: {
        h2: { type: 'STRING', description: `заголовок вида «Поводы для корпоративных игрушек в ${city.cityPrep}: ${month}»` },
        paras: { type: 'ARRAY', items: { type: 'STRING' }, description: '2 абзаца: что происходит в городе и как к этому подготовить подарки/мерч/талисманы с учётом сроков производства' },
        list: { type: 'ARRAY', items: { type: 'STRING' }, description: '3–5 ближайших событий: «дата — событие — идея изделия»' },
        faq: { type: 'ARRAY', items: { type: 'OBJECT', properties: { q: { type: 'STRING' }, a: { type: 'STRING' } }, required: ['q', 'a'] }, description: '2 вопроса заказчика из этого города с ответами' },
      },
      required: ['h2', 'paras', 'list', 'faq'],
    },
    prompt: `Факты о городе (бери только их, без выдумок; события без даты не используй):
${research.text}

Правила: не придумывай клиентов фабрики в городе и не пиши, что мы там работали; не обещай гарантий; цены не называй. Срок до события считай с учётом производства (от заявки до отгрузки обычно 5–8 недель), и если событие ближе — честно предложи следующий повод.`,
  });
  const r = parseJson(text);
  return {
    h2: plain(r.h2),
    paras: (r.paras || []).map(plain).filter(Boolean).slice(0, 3),
    list: (r.list || []).map(plain).filter(Boolean).slice(0, 5),
    faq: (r.faq || []).slice(0, 2).map((f) => ({ q: plain(f.q), a: plain(f.a) })),
    updated: now.toISOString().slice(0, 10),
  };
}

async function run() {
  const boost = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
  const now = new Date();
  const done = [];
  for (const city of pickCities(boost)) {
    try {
      const block = await localBlock(city, now);
      if (block.paras.length < 2 || block.list.length < 2) throw new Error('мало проверенных фактов');
      boost[city.slug] = block;
      done.push({ city: city.city, url: `${SITE}${city.url}`, h2: block.h2 });
      console.log(`✓ ${city.city}: ${block.h2}`);
    } catch (e) {
      console.log(`✗ ${city.city}: ${e.message}`);
    }
  }
  if (!done.length) return done;
  fs.writeFileSync(FILE, JSON.stringify(boost, null, 2) + '\n');
  // пересобираем сайт, чтобы блоки попали на страницы и в sitemap
  require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'generator', 'generate.js')], { stdio: 'inherit', env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
  fs.mkdirSync(path.dirname(LAST), { recursive: true });
  fs.writeFileSync(LAST, JSON.stringify(done));
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=true\nurls=${done.map((d) => d.url).join(' ')}\n`);
  return done;
}

async function main() {
  if (process.argv[2] === 'notify') {
    if (!fs.existsSync(LAST)) return;
    const done = JSON.parse(fs.readFileSync(LAST, 'utf8'));
    const owner = String(process.env.TELEGRAM_ALLOWED_IDS || '').split(/[\s,;]+/).filter(Boolean)[0];
    await require('./telegram').sendMessage(owner, `📍 Гео-продвижение: обновлены страницы городов\n\n${done.map((d) => `• ${d.city} — «${d.h2}»\n  ${d.url}`).join('\n\n')}\n\nНа каждой — свежие местные события как поводы для заказа и вопросы-ответы для жителей города. Яндекс получил уведомление.`);
    return;
  }
  await run();
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });

module.exports = { run, pickCities };
