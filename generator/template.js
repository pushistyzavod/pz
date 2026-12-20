// Шаблон SEO-посадочной страницы «Пушистый Завод»
const C = require('./data/config');

const esc = (s) => String(s).replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>').replace(/"/g, '"');

/* ---------- JSON-LD ---------- */
function jsonldOrganization() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': C.SITE + '/#org',
    name: 'Пушистый Завод — фабрика мягких игрушек и сувениров на заказ',
    url: C.SITE + '/',
    logo: C.SITE + '/prototype/images/logo.png',
    email: C.COMPANY.email,
    telephone: C.COMPANY.phoneTel,
    alternateName: ['Пушистый Завод', 'Pushisty Zavod', 'pushistyzavod.ru'],
    description: 'Российская фабрика полного цикла: мягкие игрушки, корпоративные маскоты, ПВХ- и ABS-фигурки, подушки, рюкзаки и тапочки с логотипом на заказ для бизнеса. Тираж от 100 штук, бесплатный макет за 2–4 дня, образец около 10 дней, тираж 3–6 недель. Собственное производство в Москве, Иваново и Улан-Удэ. Клиенты: «Пятёрочка» (300 000 маскотов), сок «Добрый», ХК «Локомотив», ПСБ, Яндекс, «Аэрофлот», Международный фестиваль молодёжи 2026 (13 000 Чебурашек за 21 день).',
    slogan: 'Игрушки с логотипом для бизнеса — от макета до тиража',
    foundingDate: '2016',
    areaServed: [{ '@type': 'Country', name: 'Россия' }, { '@type': 'Place', name: 'СНГ' }],
    knowsAbout: ['мягкие игрушки на заказ', 'корпоративные маскоты', 'ПВХ-фигурки', 'игрушки с логотипом', 'корпоративные подарки', 'промо-игрушки', 'мерч', 'ростовые куклы', 'сертификация игрушек ТР ТС 008/2011', 'маркировка «Честный знак»'],
    subjectOf: { '@type': 'NewsArticle', url: 'https://ria.ru/20260916/festival-2118104429.html', publisher: { '@type': 'Organization', name: 'РИА Новости' } },
    address: [
      { '@type': 'PostalAddress', streetAddress: 'Автозаводская ул., 23Б, корп. 2', addressLocality: 'Москва', addressCountry: 'RU', description: 'Офис продаж' },
      { '@type': 'PostalAddress', addressLocality: 'Москва', addressCountry: 'RU', description: 'Производство' },
      { '@type': 'PostalAddress', addressLocality: 'Иваново', addressRegion: 'Ивановская область', addressCountry: 'RU', description: 'Производство' },
      { '@type': 'PostalAddress', addressLocality: 'Улан-Удэ', addressRegion: 'Республика Бурятия', addressCountry: 'RU', description: 'Производство' },
    ],
    sameAs: [C.COMPANY.tg, C.COMPANY.vk, C.COMPANY.max, C.COMPANY.mapUrl, 'https://productcenter.ru/producers/34754/pushistyi-zavod'],
  };
}

function jsonldLocalBusiness() {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': C.SITE + '/#local',
    name: 'Фабрика «Пушистый Завод»',
    image: C.SITE + '/prototype/images/hero-main.webp',
    url: C.SITE + '/',
    telephone: C.COMPANY.phoneTel,
    email: C.COMPANY.email,
    priceRange: '₽₽',
    address: { '@type': 'PostalAddress', streetAddress: 'Автозаводская ул., 23Б, корп. 2', addressLocality: 'Москва', addressCountry: 'RU' },
    openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00' },
  };
}

function jsonldBreadcrumb(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem', position: i + 1,
      name: it.label,
      ...(it.url ? { item: C.SITE + it.url } : {}),
    })),
  };
}

function jsonldFAQ(faq) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question', name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

function jsonldProduct(p) {
  const line = C.PRICE_LINES[p.priceKey] || C.PRICE_LINES.toy;
  const lowPrice = line.prices[line.prices.length - 1][1];
  const highPrice = line.prices[0][1];
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.h1plain,
    description: p.desc,
    image: C.SITE + p.image,
    brand: { '@type': 'Brand', name: 'Пушистый Завод' },
    manufacturer: { '@id': C.SITE + '/#org' },
    offers: {
      '@type': 'AggregateOffer',
      url: C.SITE + p.url,
      priceCurrency: 'RUB',
      lowPrice, highPrice,
      offerCount: line.prices.length,
      availability: 'https://schema.org/InStock',
      areaServed: 'RU',
    },
  };
}

function jsonldArticle(a) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.h1plain,
    description: a.desc,
    image: C.SITE + a.image,
    datePublished: a.date,
    dateModified: a.updated || a.date,
    author: a.author ? { '@type': 'Person', name: a.author.name, jobTitle: a.author.role, worksFor: { '@id': C.SITE + '/#org' }, ...(a.author.photo ? { image: C.SITE + a.author.photo } : {}) } : { '@type': 'Organization', name: 'Пушистый Завод', url: C.SITE + '/' },
    publisher: { '@id': C.SITE + '/#org' },
    mainEntityOfPage: C.SITE + a.url,
  };
}

/* ---------- Блоки ---------- */
function head(p, schemas) {
  const ogImage = C.SITE + p.image;
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${C.SITE}${p.url}">
<meta name="robots" content="${p.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Пушистый Завод">
<meta property="og:locale" content="ru_RU">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${C.SITE}${p.url}">
<meta property="og:image" content="${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.desc)}">
<meta name="twitter:image" content="${ogImage}">
<link rel="icon" type="image/png" href="/prototype/images/favicon.png">
<link rel="apple-touch-icon" href="/prototype/images/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat+Alternates:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/prototype/css/landing.css?v=${ASSET_VERSION}">
${schemas.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n')}
</head>
<body>
`;
}

function breadcrumbs(items) {
  return `<nav class="crumbs" aria-label="Хлебные крошки"><div class="container"><ol>` +
    items.map((it, i, arr) => {
      const last = i === arr.length - 1;
      return `<li>${last ? `<span aria-current="page">${esc(it.label)}</span>` : `<a href="${it.url}">${esc(it.label)}</a>`}</li>`;
    }).join('') +
    `</ol></div></nav>`;
}

function hero(p) {
  return `<section class="hero"><div class="container">
  <div>
    <span class="eyebrow">${esc(p.eyebrow)}</span>
    <h1>${p.h1}</h1>
    <p class="sub">${esc(p.sub)}</p>
    <div class="hero-cta">
      <a class="btn btn-primary" href="#cta">Получить расчёт</a>
      <a class="btn btn-ghost" href="#works">Примеры работ</a>
    </div>
    <div class="hero-facts">
      <span class="fact"><i>${ic('📦')}</i> Тираж от 100 шт</span>
      <span class="fact"><i>${ic('🎯')}</i> Образец ~10 дней</span>
      <span class="fact"><i>${ic('⏱')}</i> Тираж 3–6 недель</span>
      <span class="fact"><i>${ic('📄')}</i> Договор, УПД</span>
    </div>
  </div>
  <div class="hero-img"><img src="${p.image}" alt="${esc(p.imgAlt)}" width="480" height="340" fetchpriority="high" decoding="async"></div>
</div></section>`;
}

function introBlock(p) {
  return `<section><div class="container">
  <h2>${p.introH2}</h2>
  <div class="prose">${p.intro.map((t) => `<p>${t}</p>`).join('')}</div>
</div></section>`;
}

// Уникальный дополнительный блок страницы (extra): разводит похожие кластеры
// по search intent и убирает шаблонность
function extraBlock(p) {
  if (!p.extra) return '';
  const items = (p.extra.list || []).map((li) => `<li>${li}</li>`).join('');
  return `<section style="padding-top:0"><div class="container">
  <h2>${p.extra.h2}</h2>
  <div class="prose">${(p.extra.paras || []).map((t) => `<p>${t}</p>`).join('')}${items ? `<ul>${items}</ul>` : ''}</div>
</div></section>`;
}



const clOf = (p) => (C.H2.benefits[p.cluster] ? p.cluster : 'default');

// Фирменные иконки вместо эмодзи (линии в цветах сайта). Ключ — эмодзи из данных,
// поэтому в data/*.js ничего менять не нужно: неизвестный ключ выводится как есть.
const ICON_PATHS = {
  '🏭': '<path d="M3 21V10.5l5 3v-3l5 3v-3l5 3V6l3-1v16z"/><path d="M7 17.5h2M11 17.5h2M15 17.5h2"/>',
  '✅': '<path d="M12 3l7 3v5c0 4.6-3 8.5-7 10-4-1.5-7-5.4-7-10V6z"/><path d="M8.8 12.2l2.2 2.2 4.3-4.4"/>',
  '🎯': '<circle cx="6.8" cy="7" r="2.6"/><circle cx="17.2" cy="7" r="2.6"/><circle cx="12" cy="13.5" r="7"/><path d="M9.6 12h.01M14.4 12h.01"/><path d="M10.5 16c.9.7 2.1.7 3 0"/><ellipse cx="12" cy="15.2" rx="2.6" ry="2"/>',
  '📄': '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h4"/>',
  '🚚': '<path d="M2.5 6.5h11.5v10H2.5z"/><path d="M14 10h4l3.5 3.5v3H14"/><circle cx="6.5" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/>',
  '⏱': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.8 1.8"/><path d="M10 2.5h4"/>',
  '💳': '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19"/><path d="M6.5 15h4"/>',
  '📦': '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5"/><path d="M12 12v9"/>',
};
const ic = (e) => (ICON_PATHS[e] ? `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON_PATHS[e]}</svg>` : e);

function benefitsBlock(p) {
  const items = p.benefits || C.BENEFITS;
  const cl = clOf(p);
  return `<section class="soft"><div class="container">
  <h2>${C.H2.benefits[cl]}</h2>
  <p class="lead">${C.LEADS.benefits[cl]}</p>

  <div class="cards6">${items.map((b) => `<div class="card6"><div class="i">${ic(b.i)}</div><b>${b.b}</b><p>${b.p}</p></div>`).join('')}</div>
</div></section>`;
}

function statsBlock() {
  return `<section style="padding-top:0"><div class="container">
  <div class="stats">${C.STATS.map((s) => `<div class="stat"><b>${s.b}</b><span>${s.s}</span></div>`).join('')}</div>
</div></section>`;
}

function stepsBlock(p) {
  const steps = p.steps || C.STEPS_SOFT;
  const cl = clOf(p);
  const h2 = C.H2.steps[cl] || C.H2.steps.default;
  const lead = C.LEADS.steps[cl] || C.LEADS.steps.default;
  return `<section><div class="container">
  <h2>${h2}</h2>
  <p class="lead">${lead}</p>

  <div class="steps">${steps.map((s) => `<div class="step"><b>${s.b}</b><p>${s.p}</p><span class="t">${s.t}</span></div>`).join('')}</div>
</div></section>`;
}

// Ротация кейсов: берём топ-12 релевантных и сдвигаем окно по индексу страницы,
// чтобы разные страницы показывали разные подборки примеров (меньше дублей блоков).
function pickCases(p, n) {
  const tags = p.caseTags || ['toy'];
  const scored = C.CASES.map((c) => ({ c, score: c.tags.filter((t) => tags.includes(t)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  const win = scored.slice(0, Math.max(n, 12));
  if (win.length > n && p.caseOffset) {
    const r = p.caseOffset % win.length;
    win.push(...win.splice(0, r));
  }
  const picked = win.slice(0, n).map((x) => x.c);

  // добираем любыми, если по тегам не хватило
  if (picked.length < n) {
    for (const c of C.CASES) {
      if (picked.length >= n) break;
      if (!picked.includes(c)) picked.push(c);
    }
  }
  return picked;
}

function worksBlock(p) {
  const cases = pickCases(p, 8);
  const cl = clOf(p);
  return `<section class="soft" id="works"><div class="container">
  <h2>${C.H2.works[cl] || C.H2.works.default}</h2>

  <p class="lead">Реальные тиражи, произведённые на нашей фабрике. Больше кейсов — в разделе <a href="/works/" style="color:var(--blue);font-weight:600">«Наши работы»</a>.</p>
  <div class="works-grid">${cases.map((c) => `<div class="work"><div class="ph"><img src="/prototype/images/works/${c.img}" alt="${esc(c.cap)} — производство Пушистый Завод" loading="lazy" decoding="async"></div><div class="cap"><b>${esc(c.cap)}</b><span>Тираж: ${c.qty}</span></div></div>`).join('')}</div>
  <div class="works-more"><a class="btn btn-blue" href="/works/">Все наши работы</a></div>
</div></section>`;
}

function priceBlock(p) {
  const line = C.PRICE_LINES[p.priceKey] || C.PRICE_LINES.toy;
  const rows = line.prices.map(([qty, price]) => `<tr><td>${qty.toLocaleString('ru-RU')} шт</td><td><b>от ${price.toLocaleString('ru-RU')} ₽/шт</b></td><td>от ${(qty * price).toLocaleString('ru-RU')} ₽</td></tr>`).join('');
  return `<section id="prices"><div class="container">
  <h2>Цены и тиражи</h2>
  <p class="lead">Ориентировочные цены на ${esc(line.label)} с брендированием. Точная смета — после брифа: зависит от материалов, сложности лекал и упаковки.</p>
  <table class="price-tbl"><thead><tr><th>Тираж</th><th>Цена за штуку</th><th>Стоимость партии</th></tr></thead><tbody>${rows}</tbody></table>
  <p class="price-note">* В цену включены: материалы, брендирование (вышивка или печать), бирка, полиэтиленовая упаковка. Отдельно считаются: разработка персонажа «с нуля», пресс-форма для ПВХ, подарочная упаковка, доставка. Сигнальный образец вычитается из суммы тиража.</p>
</div></section>`;
}

function deliveryBlock(p) {
  const cityText = p.deliveryText ? p.deliveryText : p.city
    ? `В ${p.cityPrep || p.city} партии отправляем транспортными компаниями СДЭК, Деловые Линии, ПЭК и ЖелДорЭкспедиция. Ориентировочный срок доставки — ${p.delivery}. Трек-номер присылаем в день отгрузки.`
    : 'Отправляем партии по всей России: СДЭК, Деловые Линии, ПЭК, ЖелДорЭкспедиция. Срок доставки — 1–7 дней в зависимости от города. Трек-номер присылаем в день отгрузки.';
  const cl = clOf(p);
  return `<section class="soft"><div class="container">
  <h2>${C.H2.delivery[cl] || C.H2.delivery.default}</h2>

  <div class="cards6">
    <div class="card6"><div class="i">${ic('💳')}</div><b>Оплата</b><p>Договор, счёт, безналичный расчёт, УПД. Работаем по предоплате: после оплаты счёта запускаем образец или тираж.</p></div>
    <div class="card6"><div class="i">${ic('⏱')}</div><b>Сроки</b><p>Макет — 2–4 дня, образец — ~10 дней, тираж — 3–6 недель. Дату отгрузки фиксируем в договоре и отвечаем за неё.</p></div>
    <div class="card6"><div class="i">${ic('🚚')}</div><b>Доставка</b><p>${cityText}</p></div>
  </div>
</div></section>`;
}

// Три отзыва с Яндекс Карт на страницу: сначала подходящие по теме страницы (tags),
// остальные — по кругу от хэша адреса, чтобы на разных страницах были разные отзывы
function reviewPick(url) {
  const n = C.REVIEWS.length;
  let h = 0;
  for (const ch of url) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  const rotate = (list) => list.map((_, i) => list[(h + i) % list.length]);
  const themed = rotate(C.REVIEWS.filter((r) => r.tags.some((t) => url.includes(t))));
  const all = rotate(C.REVIEWS);
  const out = [];
  for (const r of [...themed, ...all]) if (out.length < 3 && !out.includes(r)) out.push(r);
  return out;
}

function reviewCards(items) {
  const link = C.REVIEWS_URL.replace(/&/g, '&amp;');
  return items.map((r) => `<div class="review"><div class="rh"><img src="/prototype/images/reviews/${r.ava}" alt="${esc(r.name)} — отзыв на Яндекс Картах" width="48" height="48" loading="lazy" decoding="async"><div><b>${esc(r.name)}</b><span>${r.date} · <a href="${link}" target="_blank" rel="noopener">на Яндекс Картах →</a></span></div></div><div class="stars">★★★★★</div><p>«${esc(r.text)}»</p></div>`).join('');
}

function reviewsBlock(p) {
  const cl = clOf(p);
  return `<section><div class="container">
  <h2>${C.H2.reviews[cl] || C.H2.reviews.default}</h2>

  <p class="lead">Реальные отзывы клиентов с Яндекс Карт — по ссылке можно прочитать оригинал.</p>
  <div class="reviews-grid">${reviewCards(reviewPick(p.url))}</div>
</div></section>`;
}

function clientsBlock() {
  const logos = [1, 2, 3, 4, 5, 6].map((n) => `<img src="/prototype/images/clients/client-${n}.png" alt="Клиент фабрики Пушистый Завод" loading="lazy" decoding="async">`).join('');
  return `<section style="padding-top:0"><div class="container center">
  <div class="clients-row">${logos}</div>
  <div class="trust" style="margin-top:26px">${C.TRUST.map((t) => `<span>${t}</span>`).join('')}</div>
</div></section>`;
}

function faqBlock(p) {
  return `<section class="soft faq-sec"><div class="container">
  <h2>Частые <span>вопросы</span></h2>
  <p class="lead">Собрали ответы на вопросы, которые задают чаще всего. Не нашли свой — позвоните ${C.COMPANY.phone}, расскажем.</p>
  <div class="faq">${p.faq.map((f) => `<details><summary>${esc(f.q)}</summary><div class="a">${esc(f.a)}</div></details>`).join('')}</div>
</div></section>`;
}

function relatedBlock(p, all) {
  const groups = p.relatedGroups || [];
  const seen = new Set([p.url]);
  const html = groups.map((g) => {
    const links = g.pages.map((slug) => {
      const t = all.bySlug[slug];
      if (!t || seen.has(t.url)) return '';
      seen.add(t.url);
      return t ? `<a class="rel" href="${t.url}"><b>${esc(t.linkLabel || t.h1plain)}</b><span>${esc(t.linkDesc || t.desc.slice(0, 72) + '…')}</span></a>` : '';
    }).join('');
    return `<h3>${esc(g.title)}</h3><div class="rel-grid">${links}</div>`;
  }).join('');
  // Ссылки на главные разделы с запросами в тексте ссылки — Яндекс видит, какие страницы основные
  const core = [
    ['/soft-toys/', 'Мягкие игрушки на заказ с логотипом'],
    ['/pvc-figures/', 'ПВХ-фигурки и пластиковые фигурки на заказ'],
    ['/', 'Фабрика по производству игрушек на заказ'],
  ];
  if (p.cluster === 'plastic') core.unshift(core.splice(1, 1)[0]);
  const coreHtml = `<p class="core-links" style="margin:0 0 22px;font-size:15px">Основные разделы: ${core.filter(([u]) => u !== p.url).map(([u, t]) => `<a href="${u}">${t}</a>`).join(' · ')}</p>`;
  return `<section><div class="container rel-wrap">
  <h2 style="margin-bottom:22px">Смотрите <span>также</span></h2>
  ${coreHtml}
  ${html}
</div></section>`;
}

function ctaBlock(p) {
  return `<section id="cta" style="padding-bottom:0"><div class="container">
  <div class="cta">
    <div>
      <h2>Получите расчёт <span>за 1 рабочий день</span></h2>
      <p>Оставьте заявку — обсудим задачу, предложим варианты под бюджет и пришлём смету со сроками. Бесплатно нарисуем макет будущего изделия.</p>
      <div class="contacts">
        <a href="tel:${C.COMPANY.phoneTel}"><svg width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="flex:none;vertical-align:-0.2em;margin-right:.35em"><path d="M5 3h3.5l1.6 4.2-2.2 1.4a11 11 0 006.5 6.5l1.4-2.2L20 14.5V18a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z"/></svg>${C.COMPANY.phone}</a>
        <a href="${C.COMPANY.tg}" target="_blank" rel="noopener">Telegram</a>
        <a href="mailto:${C.COMPANY.email}"><svg width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="flex:none;vertical-align:-0.2em;margin-right:.35em"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/></svg>${C.COMPANY.email}</a>
      </div>
    </div>
    <form data-api-form data-form-name="${esc(p.formName)}">
      <input type="text" name="name" placeholder="Ваше имя" required>
      <input type="tel" name="phone" placeholder="Телефон" required>
      <input type="email" name="email" placeholder="E-mail">
      <textarea name="product" rows="3" placeholder="Что изготовить? Например: ${esc(p.formHint)}"></textarea>
      <button class="btn btn-primary" type="submit">Получить расчёт</button>
      <small>Нажимая кнопку, вы соглашаетесь с <a href="/privacy/">политикой конфиденциальности</a>. Ответим в течение рабочего дня.</small>
    </form>
  </div>
</div></section>`;
}

/* ---------- Блок городов (для /dostavka-po-rf/ — входная точка гео-кластера) ---------- */
function citiesBlock(all) {
  const seen = new Set();
  const cities = Object.values(all.bySlug).filter((t) => {
    if (!t || t.cluster !== 'cities' || !t.city || seen.has(t.slug)) return false;
    seen.add(t.slug);
    return true;
  }).sort((a, b) => String(a.city).localeCompare(String(b.city), 'ru'));
  if (!cities.length) return '';
  const links = cities.map((t) => `<a href="${t.url}" style="display:block;background:#fff;border:1px solid #eceef3;border-radius:12px;padding:11px 16px;font-size:14px;font-weight:600;color:#22242b;text-decoration:none">${esc(t.city)}</a>`).join('');
  return `<section><div class="container">
  <h2>Города <span>доставки</span></h2>
  <p class="lead">Отгружаем тиражи в 80+ городов России — от Калининграда до Владивостока. На странице каждого города: сроки, логистика и условия работы.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px">${links}</div>
</div></section>`;
}

/* ---------- Сборка посадочной страницы ---------- */

// Местный блок страницы города от гео-агента (bot/geo.js): свежие поводы и события города
function localBlock(p) {
  if (!p.local) return '';
  const items = (p.local.list || []).map((li) => `<li>${esc(li)}</li>`).join('');
  return `<section style="padding-top:0"><div class="container">
  <h2>${esc(p.local.h2)}</h2>
  <div class="prose">${(p.local.paras || []).map((t) => `<p>${esc(t)}</p>`).join('')}${items ? `<ul>${items}</ul>` : ''}</div>
</div></section>`;
}

// Раздел от оптимизатора (bot/optimizer.js) под запросы, по которым страница на 6–20 месте
function boostBlock(p) {
  if (!p.boost) return '';
  const items = (p.boost.list || []).map((li) => `<li>${esc(li)}</li>`).join('');
  return `<section style="padding-top:0"><div class="container">
  <h2>${esc(p.boost.h2)}</h2>
  <div class="prose">${(p.boost.paras || []).map((t) => `<p>${esc(t)}</p>`).join('')}${items ? `<ul>${items}</ul>` : ''}</div>
</div></section>`;
}

// Раздел оптимизатора для ручных главных страниц (главная, «Мягкие игрушки», «ПВХ»): вопросы — внутри раздела
function coreBoostBlock(b) {
  if (!b) return '';
  const items = (b.list || []).map((li) => `<li>${esc(li)}</li>`).join('');
  const faq = (b.faq || []).map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('');
  return `<section id="boost"><div class="container">
  <h2>${esc(b.h2)}</h2>
  <div class="prose">${(b.paras || []).map((t) => `<p>${esc(t)}</p>`).join('')}${items ? `<ul>${items}</ul>` : ''}${faq}</div>
</div></section>`;
}

function renderLanding(p, all) {

  const schemas = [
    jsonldOrganization(),
    jsonldLocalBusiness(),
    jsonldBreadcrumb(p.crumbs),
    jsonldFAQ(p.faq),
    p.schemaType === 'Service' ? null : jsonldProduct(p),
  ].filter(Boolean);
  if (p.schemaType === 'Service') {
    schemas.push({
      '@context': 'https://schema.org', '@type': 'Service',
      name: p.h1plain, description: p.desc, url: C.SITE + p.url,
      provider: { '@id': C.SITE + '/#org' },
      areaServed: p.city ? { '@type': 'City', name: p.city } : 'RU',
    });
  }

  return head(p, schemas)
    + breadcrumbs(p.crumbs)
    + hero(p)
    + introBlock(p)
    + extraBlock(p)
    + boostBlock(p)
    + localBlock(p)
    // lean: страницы городов и отраслей без кейсов — без самых общих блоков, чтобы основной текст был уникальным
    + (p.lean ? '' : benefitsBlock(p))

    + statsBlock()
    + stepsBlock(p)
    + featuredCaseBlock(p)
    + worksBlock(p)
    + (p.lean ? '' : priceBlock(p))
    + deliveryBlock(p)
    + reviewsBlock(p)
    + clientsBlock()
    + faqBlock(p)
    + relatedBlock(p, all)
    + (p.showCities ? citiesBlock(all) : '')
    + ctaBlock(p)
    + `<script src="/prototype/js/site.js?v=${ASSET_VERSION}" defer></script>\n</body>\n</html>\n`;
}

// Кейс «Международный фестиваль молодёжи 2026» — на подходящих посадочных (data/featured-case.js).
// Стили внутри блока: landing.css подключается без версии и кэшируется браузерами
const FEATURED = require('./data/featured-case');
function featuredCaseBlock(p) {
  const t = FEATURED.PAGES[p.slug];
  if (!t) return '';
  const c = FEATURED.CASE;
  return `<style>
.fcs{padding:56px 0;background:linear-gradient(135deg,#0d1b4d 0%,#23206b 52%,#4a1f63 100%);color:#fff}
.fcs .fcs-in{display:grid;grid-template-columns:1.1fr 1fr;gap:34px;align-items:center}
.fcs .fcs-tag{display:inline-flex;align-items:center;gap:8px;padding:6px 13px;border-radius:30px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.fcs .fcs-tag i{width:8px;height:8px;border-radius:50%;background:#ff4d6d;box-shadow:0 0 0 4px rgba(255,77,109,.25)}
.fcs h2{color:#fff;margin:16px 0 12px;font-size:clamp(24px,3.2vw,36px);line-height:1.15}
.fcs h2 span{background:linear-gradient(100deg,#ffd166,#ff8fb8 60%,#a8b8ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.fcs p{margin:0 0 18px;font-size:16px;line-height:1.65;color:rgba(255,255,255,.86)}
.fcs ul{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px;padding:0;list-style:none}
.fcs li{padding:7px 12px;border-radius:10px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);font-size:13.5px;font-weight:600}
.fcs .fcs-btns{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center}
.fcs .fcs-btn{display:inline-flex;align-items:center;justify-content:center;padding:13px 22px;border-radius:30px;background:linear-gradient(120deg,#ff6099,#ff8ab8);color:#fff;font-weight:700;text-decoration:none;text-align:center}
.fcs .fcs-link{color:#ffd166;font-weight:700;text-decoration:underline;text-underline-offset:3px}
.fcs .fcs-ph{position:relative;display:block;border-radius:20px;overflow:hidden;border:1px solid rgba(255,255,255,.16);box-shadow:0 26px 60px -30px rgba(0,0,0,.7)}
.fcs .fcs-ph img{display:block;width:100%;height:auto}
.fcs .fcs-ph b{position:absolute;left:50%;top:50%;width:72px;height:72px;margin:-36px 0 0 -36px;border-radius:50%;background:rgba(255,96,153,.92);display:flex;align-items:center;justify-content:center;font-size:26px;box-shadow:0 0 0 10px rgba(255,96,153,.25)}
.fcs .fcs-ph small{position:absolute;left:12px;bottom:12px;padding:5px 10px;border-radius:8px;background:rgba(0,0,0,.6);font-size:12.5px;color:#fff}
@media (max-width:900px){.fcs{padding:42px 0}.fcs .fcs-in{grid-template-columns:1fr}.fcs .fcs-btn{width:100%}}
</style>
<section class="fcs" aria-label="Кейс: Международный фестиваль молодёжи 2026"><div class="container"><div class="fcs-in">
  <div>
    <span class="fcs-tag"><i></i>Кейс · Международный фестиваль молодёжи 2026</span>
    <h2>${t.h2}</h2>
    <p>${t.lead}</p>
    <ul><li><svg width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="flex:none;vertical-align:-0.2em;margin-right:.35em"><circle cx="6.8" cy="7" r="2.6"/><circle cx="17.2" cy="7" r="2.6"/><circle cx="12" cy="13.5" r="7"/><path d="M9.6 12h.01M14.4 12h.01"/><ellipse cx="12" cy="15.4" rx="2.6" ry="2"/></svg>13 000 шт за 21 день</li><li><svg width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="flex:none;vertical-align:-0.2em;margin-right:.35em"><rect x="3" y="6.5" width="18" height="12.5" rx="2.2"/><path d="M8.5 3l3.5 3.5L15.5 3"/></svg>Эфир Первого канала</li><li><svg width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="flex:none;vertical-align:-0.2em;margin-right:.35em"><path d="M4 8.5h3l1.8-2.5h6.4L17 8.5h3V19H4z"/><circle cx="12" cy="13.5" r="3.4"/></svg>Фото в РИА Новости</li><li><svg width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="flex:none;vertical-align:-0.2em;margin-right:.35em"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.4 2.6 3.6 5.6 3.6 9s-1.2 6.4-3.6 9c-2.4-2.6-3.6-5.6-3.6-9S9.6 5.6 12 3z"/></svg>Участники из 191 страны</li></ul>
    <div class="fcs-btns">
      <a class="fcs-btn" href="${c.news}">Смотреть видео и историю</a>
      <a class="fcs-link" href="${c.ria}" target="_blank" rel="noopener">Читать статью на РИА Новости →</a>
    </div>
  </div>
  <a class="fcs-ph" href="${c.news}"><img src="${c.photo}" alt="Участники Международного фестиваля молодёжи 2026 с мягкими Чебурашками производства Пушистого Завода — кадр эфира Первого канала" width="1280" height="720" loading="lazy" decoding="async"><b>▶</b><small>Первый канал · гала-концерт закрытия</small></a>
</div></div></section>`;
}

/* ---------- Хаб-страница ---------- */

function renderHub(p, all) {
  const schemas = [jsonldOrganization(), jsonldBreadcrumb(p.crumbs), jsonldFAQ(p.faq)];
  const groups = p.hubGroups.map((g) => {
    const cards = g.slugs.map((slug) => {
      const t = all.bySlug[slug];
      return t ? `<a class="hub" href="${t.url}"><b>${esc(t.h1plain)}</b><span>${esc(t.desc)}</span></a>` : '';
    }).join('');
    return `<section style="padding-top:34px"><div class="container"><h2>${esc(g.title)}</h2><div class="hub-grid">${cards}</div></div></section>`;
  }).join('');
  return head(p, schemas)
    + breadcrumbs(p.crumbs)
    + hero(p)
    + introBlock(p)
    + groups
    + faqBlock(p)
    + ctaBlock(p)
    + `<script src="/prototype/js/site.js?v=${ASSET_VERSION}" defer></script>\n</body>\n</html>\n`;
}

/* ---------- Статья блога ---------- */
// Подпись автора: фото или инициалы, имя и должность
function authorByline(au) {
  const initials = au.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2);
  const pic = au.photo
    ? `<img src="${au.photo}" alt="${esc(au.name)}" width="44" height="44" style="width:44px;height:44px;border-radius:50%;object-fit:cover;flex:none">`
    : `<span aria-hidden="true" style="width:44px;height:44px;border-radius:50%;flex:none;display:inline-flex;align-items:center;justify-content:center;background:${au.color};color:#fff;font-weight:700;font-size:15px">${initials}</span>`;
  return `<div class="byline" style="display:flex;align-items:center;gap:12px;margin-top:16px">${pic}<div style="line-height:1.3"><b style="display:block;font-size:15px;color:#22242b">${esc(au.name)}</b><span style="font-size:13.5px;color:#6b6b76">${esc(au.role.charAt(0).toUpperCase() + au.role.slice(1))} «Пушистого Завода»</span></div></div>`;
}
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const humanDate = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return `${d} ${MONTHS_GEN[m - 1]} ${y}`; };
// Обложка статьи со ссылкой на автора и лицензию (свободное изображение)
function coverFigure(cv) {
  // своё фото фабрики: подпись вместо ссылки на автора свободной картинки
  if (!cv.credit) {
    return `<figure style="margin:0 0 26px"><img src="${cv.src}" alt="${esc(cv.alt)}" width="${cv.width}" height="${cv.height}" style="width:100%;height:auto;border-radius:20px" fetchpriority="high" decoding="async">`
      + (cv.caption ? `<figcaption style="margin-top:8px;font-size:13px;color:#6b6b76">${esc(cv.caption)}</figcaption>` : '') + '</figure>';
  }
  const c = cv.credit || {};
  const who = [c.author, c.source].filter(Boolean).map(esc).join(', ');
  return `<figure style="margin:0 0 26px"><img src="${cv.src}" alt="${esc(cv.alt)}" width="${cv.width}" height="${cv.height}" style="width:100%;height:auto;border-radius:20px" fetchpriority="high" decoding="async">`
    + `<figcaption style="margin-top:8px;font-size:12px;color:#8a8f9c">Фото: <a href="${esc(c.url)}" target="_blank" rel="noopener nofollow" style="color:inherit">${who}</a>, ${esc(c.license)}</figcaption></figure>`;
}
// Подписи колонок у ячеек таблиц статей (data-label): на телефоне таблица
// показывается карточками — строка за строкой, у каждого значения своя подпись
function labelTables(html) {
  return String(html).replace(/<table[^>]*>[\s\S]*?<\/table>/g, (table) => {
    const head = (table.match(/<tr[^>]*>([\s\S]*?)<\/tr>/) || [])[1] || '';
    if (!/<th/.test(head)) return table;
    const labels = [...head.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/"/g, '&quot;').trim());
    return table.replace(/<tr[^>]*>[\s\S]*?<\/tr>/g, (row) => {
      let n = 0;
      return row.replace(/<td(\s[^>]*)?>/g, (td, attrs = '') => (labels[n] ? `<td${attrs} data-label="${labels[n++]}">` : (n++, td)));
    });
  });
}

function renderArticle(a, all) {
  const schemas = [jsonldOrganization(), jsonldBreadcrumb(a.crumbs), jsonldArticle(a), a.faq ? jsonldFAQ(a.faq) : null].filter(Boolean);
  const related = (a.related || []).map((slug) => {
    const t = all.bySlug[slug];
    return t ? `<a class="rel" href="${t.url}"><b>${esc(t.linkLabel || t.h1plain)}</b><span>${esc((t.desc || '').slice(0, 72))}…</span></a>` : '';
  }).join('');
  return head(a, schemas)
    + breadcrumbs(a.crumbs)
    + `<section class="hero" style="padding-bottom:20px"><div class="container">
  <div>
    <span class="eyebrow">${esc(a.eyebrow)}</span>
    <h1 style="font-size:36px">${a.h1}</h1>
    <div class="meta" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:0;margin-top:14px;font-size:14px;color:#6b6b76"><span class="cat" style="background:#eef1f8;color:#639aee;font-weight:600;border-radius:20px;padding:4px 12px">${esc(a.category)}</span><span>${a.dateHuman}</span>${a.updated && a.updated !== a.date ? `<span>· обновлено ${humanDate(a.updated)}</span>` : ''}</div>
    ${a.author ? authorByline(a.author) : ''}
  </div>
</div></section>`
    + `<section style="padding-top:26px"><div class="container"><div class="article">${a.cover ? coverFigure(a.cover) : ''}${labelTables(a.body)}${labelTables(a.bodyExtra || '')}<p class="core-links" style="margin-top:28px;font-size:15px">Заказать на фабрике: <a href="/soft-toys/">мягкие игрушки на заказ с логотипом</a> · <a href="/pvc-figures/">ПВХ-фигурки на заказ</a> · <a href="/">производство игрушек «Пушистый Завод»</a></p></div></div></section>`

    + (a.faq ? faqBlock(a) : '')
    + ctaBlock(a)
    + `<script src="/prototype/js/site.js?v=${ASSET_VERSION}" defer></script>\n</body>\n</html>\n`;
}

// Версия css/js в адресах (?v=…) — меняется при каждом изменении site.js, чтобы обновился кэш
const ASSET_VERSION = '20261220c';

module.exports = { coreBoostBlock, renderLanding, renderHub, renderArticle, jsonldOrganization, jsonldLocalBusiness, jsonldBreadcrumb, head, breadcrumbs, ctaBlock, reviewPick, reviewCards, esc, ASSET_VERSION };
