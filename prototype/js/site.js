/*
 * Единый хедер и футер для всего сайта «Пушистый Завод».
 * Подключается на каждой странице: <script src="/prototype/js/site.js?v=20261219"></script>
 * Скрипт удаляет старые .topbar / header.nav / footer и вставляет одинаковые для всех страниц.
 */
(function () {
  var PHONE_TEL = '+79896051010';
  var PHONE_HUMAN = '+7 (989) 605-10-10';
  var EMAIL = 'info@pushistyzavod.ru';

  // ---------- Общие стили хедера и футера ----------
  var css = ''
    + ':root{--sblue:#639aee;--spink:#ff6099;--sink:#22242b;--smuted:#6b6b76;--sline:#eceef3}'
    + 'body{padding-top:0}'
    // topbar
    + '.site-topbar{background:#1c1e25;color:#eceef3;font-size:13px;font-family:inherit}'
    + '.site-topbar .wrap{max-width:none;width:100%;margin:0;padding:9px 32px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;box-sizing:border-box}'
    + '.site-topbar .tb-left{display:flex;align-items:center;gap:8px;opacity:.9}'
    + '.site-topbar a{color:#eceef3;opacity:.8;text-decoration:none;transition:.15s}.site-topbar a:hover{opacity:1;color:#fff}'
    + '.site-topbar .tb-right{display:flex;gap:22px;align-items:center;flex-wrap:nowrap}'
    + '.site-topbar .tb-right a{display:inline-flex;align-items:center;gap:6px}'
    + '.site-topbar .tb-right span,.site-topbar .tb-right a{white-space:nowrap}'
    // header
    + '.site-header{position:sticky;top:0;z-index:100;background:rgba(255,255,255,.9);backdrop-filter:saturate(180%) blur(12px);border-bottom:1px solid var(--sline);font-family:inherit;transition:box-shadow .2s,background .2s}'
    + '.site-header.scrolled{box-shadow:0 8px 30px -18px rgba(20,30,80,.35);background:rgba(255,255,255,.97)}'
    + '.site-header .wrap{max-width:none;width:100%;margin:0;padding:0 32px;display:flex;align-items:center;justify-content:space-between;gap:24px;height:78px;box-sizing:border-box}'

    + '.site-logo{font-weight:700;font-size:21px;letter-spacing:-.2px;display:inline-flex;align-items:center;gap:11px;color:var(--sink);text-decoration:none;white-space:nowrap;flex:0 0 auto;margin-right:auto}'
    + '.site-logo .logo-pic{height:46px;width:auto;display:block;object-fit:contain}'
    // menu (centered)
    + '.site-menu{display:flex;align-items:center;justify-content:center;gap:2px;font-weight:500;font-size:15px;min-width:0;flex-wrap:nowrap;flex:0 1 auto}'
    + '.site-menu>a,.site-mega-trigger{position:relative;color:#3a3d46;text-decoration:none;padding:10px 12px;border-radius:10px;transition:color .15s,background .15s;white-space:nowrap}'
    + '.site-menu>a:hover,.site-mega-trigger:hover{color:var(--sink);background:#f3f5fa}'
    + '.site-menu>a::after{content:"";position:absolute;left:12px;right:12px;bottom:5px;height:2px;border-radius:2px;background:var(--spink);transform:scaleX(0);transform-origin:left;transition:transform .2s}'
    + '.site-menu>a:hover::after{transform:scaleX(1)}'
    + '.site-menu>a.active{color:var(--sink);font-weight:600}'
    + '.site-menu>a.active::after{transform:scaleX(1)}'
    // right cta
    + '.site-cta{display:flex;gap:14px;align-items:center;flex:0 0 auto;margin-left:auto}'
    + '.site-contact{display:flex;flex-direction:column;align-items:flex-end;gap:5px;line-height:1.1;flex-shrink:0}'
    + '.site-phone{font-weight:700;font-size:16.5px;white-space:nowrap;color:var(--sink);text-decoration:none;letter-spacing:-.2px}'
    + '.site-phone:hover{color:var(--sblue)}'
    + '.site-contact .msgs{display:flex;gap:6px;align-items:center}'
    + '.site-contact .msg{width:30px;height:30px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;transition:.15s;overflow:hidden;box-shadow:0 2px 7px -1px rgba(20,30,80,.25)}'
    + '.site-contact .msg img{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%}'
    + '.site-contact .msg:hover{transform:translateY(-2px);filter:brightness(1.06)}'

    + '.site-btn{display:inline-flex;align-items:center;justify-content:center;padding:13px 22px;border-radius:30px;font-weight:600;font-size:14.5px;background:var(--spink);color:#fff;text-decoration:none;border:none;cursor:pointer;transition:.2s;box-shadow:0 10px 22px -12px rgba(255,96,153,.8);white-space:nowrap;flex-shrink:0;line-height:1}'
    + '.site-btn:hover{background:var(--sblue);box-shadow:0 10px 22px -12px rgba(99,154,238,.9);transform:translateY(-1px)}'
    + '.site-burger{display:none;font-size:24px;line-height:1;background:none;border:1px solid var(--sline);border-radius:10px;width:44px;height:44px;cursor:pointer;color:var(--sink)}'
    // mega
    + '.site-mega-wrap{position:relative;display:flex;align-items:center}'
    + '.site-mega-trigger{display:inline-flex;align-items:center;gap:7px;cursor:pointer;font-weight:500}'
    + '.site-mega-trigger .arr{font-size:10px;transition:.2s;opacity:.6}'
    + '.site-mega-wrap:hover .site-mega-trigger{color:var(--sink);background:#f3f5fa}'
    + '.site-mega-wrap:hover .site-mega-trigger .arr{transform:rotate(180deg)}'
    + '.site-mega{position:fixed;left:0;right:0;top:78px;background:#fff;border-top:1px solid var(--sline);box-shadow:0 30px 60px -24px rgba(20,30,80,.3);opacity:0;visibility:hidden;transform:translateY(10px);transition:.2s;z-index:110}'
    + '.site-mega-wrap:hover .site-mega{opacity:1;visibility:visible;transform:translateY(0)}'
    + '.site-mega .inner{max-width:1240px;margin:0 auto;padding:24px 28px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px}'
    // карточки «Что производим»: у каждой своя мягкая пастель, при наведении — насыщеннее, игрушка «оживает»
    + '.site-mega{background:linear-gradient(180deg,#fff 0%,#fbfcff 100%)}'
    + '.site-mega .cat{--c1:#fff2f7;--c2:#ffe1ed;--ac:#ff6099;--sh:rgba(255,96,153,.38);position:relative;overflow:hidden;display:flex;flex-direction:column;gap:5px;padding:22px 24px;border-radius:18px;background:linear-gradient(135deg,var(--c1) 0%,var(--c2) 100%);border:1px solid rgba(255,255,255,.9);transition:transform .25s cubic-bezier(.3,1.3,.5,1),box-shadow .25s,border-color .2s;text-decoration:none}'
    + '.site-mega .cat:nth-child(2){--c1:#eef5ff;--c2:#dbe9ff;--ac:#4c8de1;--sh:rgba(76,141,225,.38)}'
    + '.site-mega .cat:nth-child(3){--c1:#f6f1ff;--c2:#e8ddff;--ac:#8d6fe8;--sh:rgba(141,111,232,.38)}'
    + '.site-mega .cat::before{content:"";position:absolute;right:-40px;top:-50px;width:170px;height:170px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.85),rgba(255,255,255,0) 70%);transition:transform .35s;pointer-events:none}'
    + '.site-mega .cat::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(135deg,var(--c2),var(--c1));opacity:0;transition:opacity .25s;z-index:0}'
    + '.site-mega .cat>*{position:relative;z-index:1}'
    + '.site-mega .cat:hover{transform:translateY(-4px);border-color:var(--ac);box-shadow:0 18px 36px -18px var(--sh)}'
    + '.site-mega .cat:hover::after{opacity:1}.site-mega .cat:hover::before{transform:scale(1.25) translate(-10px,10px)}'
    + '.site-mega .cat .i{height:62px;display:flex;align-items:flex-end}'
    + '.site-mega .cat .i img{height:62px;width:auto;max-width:100px;object-fit:contain;object-position:bottom left;filter:drop-shadow(0 6px 8px rgba(30,45,85,.22));transform-origin:50% 100%;transition:transform .3s cubic-bezier(.3,1.5,.5,1)}'
    + '.site-mega .cat:hover .i img{transform:scale(1.12) rotate(-4deg)}'
    + '.site-mega .cat b{font-size:17px;color:var(--sink)}'
    + '.site-mega .cat span.d{font-size:13px;color:#5d6170;line-height:1.4}'
    + '.site-mega .cat span.m{display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:var(--ac);margin-top:6px;transition:gap .2s}'
    + '.site-mega .cat:hover span.m{gap:9px}'
    + '@media(prefers-reduced-motion:reduce){.site-mega .cat,.site-mega .cat .i img,.site-mega .cat::before{transition:none}}'
    // footer
    + '.site-footer{background:#1c1e25;color:#c4c7d2;padding:60px 0 26px;margin-top:80px;font-family:inherit}'
    + '.site-footer .wrap{max-width:1240px;margin:0 auto;padding:0 28px}'
    + '.site-footer .cols{display:grid;grid-template-columns:2fr 1fr 1fr 1.4fr;gap:34px}'
    + '.site-footer h4{color:#fff;margin:0 0 16px;font-size:15px;letter-spacing:.2px}'
    + '.site-footer a{display:block;padding:6px 0;opacity:.8;color:#c4c7d2;text-decoration:none;transition:.15s}.site-footer a:hover{opacity:1;color:#fff}'
    + '.site-footer .brand b{color:#fff;font-size:20px}.site-footer .brand p{margin-top:12px;font-size:14px;max-width:300px;line-height:1.6}'
    + '.site-footer .brand .flogo{height:64px;width:auto;display:block;object-fit:contain;margin-bottom:14px}'
    + '.site-footer .btn-inline{margin-top:14px;display:inline-flex;padding:11px 22px;border-radius:28px;background:var(--spink);color:#fff;font-weight:600}.site-footer .btn-inline:hover{background:var(--sblue);opacity:1}'
    + '.site-footer .sochead{color:#fff;font-size:13px;margin-top:16px;margin-bottom:8px;opacity:.9}'
    + '.site-footer .socials{display:flex;gap:10px;margin-bottom:4px}'
    + '.site-footer .socials a{width:42px;height:42px;padding:0;border-radius:50%;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;opacity:.92;transition:.15s;box-shadow:0 3px 9px -2px rgba(0,0,0,.4)}'
    + '.site-footer .socials a img{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%}'
    + '.site-footer .socials a:hover{opacity:1;transform:translateY(-2px)}'
    // лайтбокс приближения фото в «Примеры работ» (все устройства, свайп на мобильных)
    + '.wlbox{position:fixed;inset:0;z-index:400;background:rgba(15,18,30,.9);display:flex;align-items:center;justify-content:center;padding:34px;opacity:0;visibility:hidden;transition:.22s}'
    + '.wlbox.open{opacity:1;visibility:visible}'
    + '.wlbox .wl-in{max-width:min(860px,100%);max-height:100%;display:flex;flex-direction:column;align-items:center;gap:14px;transform:scale(.94);transition:transform .22s}'
    + '.wlbox.open .wl-in{transform:scale(1)}'
    + '.wlbox img{max-width:100%;max-height:78vh;object-fit:contain;border-radius:16px;background:#fff;box-shadow:0 30px 70px -20px rgba(0,0,0,.55)}'
    + '.wlbox .wl-cap{color:#fff;font-size:15px;font-weight:600;text-align:center;opacity:.95}'
    + '.wlbox .wl-close{position:absolute;top:16px;right:16px;width:44px;height:44px;border-radius:50%;border:none;background:rgba(255,255,255,.14);color:#fff;font-size:22px;cursor:pointer;line-height:1;transition:.15s;z-index:2}'
    + '.wlbox .wl-close:hover{background:var(--spink)}'
    + '.wlbox .wl-nav{position:absolute;top:50%;transform:translateY(-50%);width:46px;height:46px;border-radius:50%;border:none;background:rgba(255,255,255,.14);color:#fff;font-size:24px;line-height:1;cursor:pointer;z-index:2;transition:.15s}'
    + '.wlbox .wl-nav:hover{background:var(--sblue)}'
    + '.wlbox .wl-prev{left:16px}.wlbox .wl-next{right:16px}'
    + '@media(max-width:900px){.wlbox{padding:16px}.wlbox img{max-height:70vh;border-radius:12px}.wlbox .wl-nav{width:40px;height:40px;font-size:20px}.wlbox .wl-prev{left:8px}.wlbox .wl-next{right:8px}.wlbox .wl-close{top:10px;right:10px;width:40px;height:40px}}'
    // cookie-баннер (согласие на использование cookie) — тонкая плашка внизу
    + '.ckbox{position:fixed;left:0;right:0;bottom:0;z-index:500;background:rgba(28,30,37,.97);color:#c4c7d2;padding:10px 18px;display:flex;align-items:center;justify-content:center;gap:8px 16px;flex-wrap:wrap;font-size:12.5px;line-height:1.45;text-align:center;transform:translateY(100%);opacity:0;visibility:hidden;transition:.3s;font-family:inherit}'
    + '.ckbox.show{transform:translateY(0);opacity:1;visibility:visible}'
    + '.ckbox a{color:#9ec2f5;text-decoration:underline;white-space:nowrap}'
    + '.ckbox .ck-ok{padding:7px 20px;border-radius:20px;border:none;background:var(--spink);color:#fff;font-weight:600;font-size:12.5px;cursor:pointer;font-family:inherit;transition:.15s;white-space:nowrap}'
    + '.ckbox .ck-ok:hover{background:var(--sblue)}'
    + '@media(max-width:560px){.ckbox{font-size:11.5px;padding:8px 12px;gap:6px 10px}.ckbox .ck-ok{padding:6px 16px;font-size:11.5px}}'


    + '.site-footer .legal{border-top:1px solid #33353f;margin-top:40px;padding-top:22px;font-size:13px;opacity:.7;display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;line-height:1.6}'
    + '.site-footer .legal a{display:inline;padding:0;opacity:.7;text-decoration:underline}.site-footer .legal a:hover{opacity:1;color:#fff}'
    // adaptive: плавно сжимаем хедер, чтобы меню/телефон/кнопка не выходили за края
    + '@media(max-width:1300px){'
    + '  .site-header .wrap{gap:16px;padding:0 24px}'
    + '  .site-menu{font-size:14.5px}'
    + '  .site-menu>a,.site-mega-trigger{padding:10px 9px}'
    + '  .site-menu>a::after{left:9px;right:9px}'
    + '  .site-phone{font-size:15.5px}'
    + '  .site-btn{padding:12px 18px;font-size:14px}'
    + '}'
    + '@media(max-width:1180px){'
    + '  .site-header .wrap{gap:12px;padding:0 20px}'
    + '  .site-menu{font-size:14px}'
    + '  .site-menu>a,.site-mega-trigger{padding:9px 7px}'
    + '  .site-contact .msgs{display:none}'
    + '  .site-contact{gap:0}'
    + '  .site-btn{padding:11px 16px;font-size:13.5px}'
    + '}'
    // mobile drawer — выезжающее меню справа
    + '.site-backdrop{position:fixed;inset:0;background:rgba(15,18,30,.5);z-index:290;opacity:0;visibility:hidden;transition:.25s}'
    + '.site-backdrop.open{opacity:1;visibility:visible}'
    + '.site-drawer{position:fixed;top:0;right:0;bottom:0;width:min(86%,360px);background:#fff;z-index:300;transform:translateX(105%);transition:transform .3s cubic-bezier(.22,.8,.3,1);display:flex;flex-direction:column;box-shadow:-16px 0 50px -20px rgba(20,30,80,.45)}'
    + '.site-drawer.open{transform:translateX(0)}'
    + '.site-drawer .d-head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid var(--sline)}'
    + '.site-drawer .d-head img{height:34px;width:auto}'
    + '.site-drawer .d-close{width:40px;height:40px;border-radius:50%;border:1px solid var(--sline);background:#f4f5fb;font-size:17px;line-height:1;cursor:pointer;color:var(--sink)}'
    + '.site-drawer nav{flex:1;overflow-y:auto;padding:8px 18px 18px}'
    + '.site-drawer nav a{display:flex;align-items:center;justify-content:space-between;padding:14px 4px;font-size:17px;font-weight:600;color:var(--sink);text-decoration:none;border-bottom:1px solid #f0f1f6}'
    + '.site-drawer nav a.d-label{color:var(--smuted);font-size:12.5px;text-transform:uppercase;letter-spacing:.06em;border-bottom:none;padding:16px 4px 4px;font-weight:600;cursor:default}'
    + '.site-drawer nav a.sub{padding-left:6px;font-size:15.5px;font-weight:500;color:#41454f;gap:12px;justify-content:flex-start}'
    + '.site-drawer nav a.sub img{height:34px;width:auto;object-fit:contain}'
    + '.site-drawer .d-foot{padding:16px 18px 22px;border-top:1px solid var(--sline);display:flex;flex-direction:column;gap:13px}'
    + '.site-drawer .d-phone{font-weight:700;font-size:18px;color:var(--sink);text-decoration:none}'
    + '.site-drawer .d-msgs{display:flex;gap:10px}'
    + '.site-drawer .d-msgs a{width:38px;height:38px;border-radius:50%;overflow:hidden;box-shadow:0 2px 7px -1px rgba(20,30,80,.25);display:block}'
    + '.site-drawer .d-msgs img{width:100%;height:100%;object-fit:cover;display:block}'
    + '.site-drawer .d-btn{display:inline-flex;align-items:center;justify-content:center;padding:14px;border-radius:28px;background:var(--spink);color:#fff;font-weight:600;font-size:15px;text-decoration:none;box-shadow:0 10px 22px -12px rgba(255,96,153,.8)}'
    // На мобильных hero-форму скрываем (по просьбе заказчика — чистый первый экран)
    + '@media(max-width:900px){.hero-form,.hero-alt{display:none}}'
    + '@media(max-width:1040px){'
    + '  .site-header .wrap{height:70px;gap:14px}'
    + '  .site-logo .logo-pic{height:38px}'
    + '  .site-menu{display:none}'
    + '  .site-cta{margin-left:auto;gap:10px}.site-contact{display:none}'
    + '  .site-cta .site-btn{display:inline-flex;padding:11px 16px;font-size:13px}'
    + '  .site-burger{display:inline-flex;align-items:center;justify-content:center}'
    + '  .site-topbar .tb-left{display:none}'
    + '  .site-footer .cols{grid-template-columns:1fr 1fr}'
    + '}'
    + '@media(max-width:560px){'
    + '  .site-header .wrap{padding:0 16px}.site-topbar .wrap{padding:8px 12px}'
    + '  .site-topbar .tb-right{gap:12px;font-size:12px}'
    + '  .site-cta{gap:7px}'
    + '  .site-cta .site-btn{padding:9px 12px;font-size:12px}'
    + '  .site-burger{width:40px;height:40px;font-size:20px}'
    + '  .site-footer .cols{grid-template-columns:1fr}'
    + '  .site-logo{font-size:14px;gap:6px}.site-logo .logo-pic{height:30px}'
    + '  .site-mega .inner{padding:16px}'
    + '}'
    + '@media(max-width:380px){'
    + '  .site-topbar .tb-right{gap:8px;font-size:11px}'
    + '  .site-logo{font-size:0}'
    + '  .site-logo .logo-pic{height:28px}'
    + '}'
    // ==== Карусель «Наши новые работы» (бесконечная бегущая строка круглых фото) ====
    + '.nworks{margin:0;background:#fff}'
    + '.nworks-bar{background:linear-gradient(90deg,#ff5f9e,#ff83bd);color:#fff;text-align:center;font-weight:700;font-size:clamp(20px,3vw,30px);padding:16px 20px;letter-spacing:.01em}'
    + '.nworks-view{overflow:hidden;padding:26px 0;background:#fff}'
    // margin-right вместо gap: обе половины ленты одинаковой ширины → стык бесшовный, без рывка
    + '.nworks-track{display:flex;width:max-content;will-change:transform;animation:nw 60s linear infinite}'
    // Вырезанные PNG прямо на белом фоне — без круглой рамки, уши/детали не обрезаются
    + '.nworks-track img{width:150px;height:150px;object-fit:contain;flex:0 0 auto;margin-right:26px}'
    + '@keyframes nw{to{transform:translateX(-50%)}}'
    + '@media(max-width:560px){.nworks-track img{width:112px;height:112px;margin-right:16px}.nworks-view{padding:18px 0}}'
    // «Нам доверяют» — мягкий фирменный фон (розовый→голубой) вместо серого
    + '.clients{background:linear-gradient(120deg,#fdeef6 0%,#e9f1ff 100%)!important}'
    // Ghost-кнопки («Смотреть наши работы» и т.п.) — яркие, как основная розовая
    + '.btn-ghost{background:linear-gradient(120deg,#639aee,#8db8f5)!important;color:#fff!important;border:none;box-shadow:0 12px 26px -10px rgba(99,154,238,.6)}'
    + '.btn-ghost:hover{background:linear-gradient(120deg,#ff6099,#ff8ab8)!important;color:#fff!important}';

  // ---------- Разметка ----------
  var topbar =
    '<div class="site-topbar"><div class="wrap">'
    + '<div class="tb-left">Собственное производство в РФ · Опт от 100 штук · Работаем с юрлицами по договору</div>'
    + '<div class="tb-right">'
    + '<span>Пн–Пт 9:00–18:00 (МСК)</span>'
    + '<a href="mailto:' + EMAIL + '"><svg width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="flex:none;vertical-align:-0.2em;margin-right:.35em"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/></svg>' + EMAIL + '</a>'
    + '</div></div></div>';


  var header =
    '<header class="site-header"><div class="wrap">'
    + '<a class="site-logo" href="/"><img class="logo-pic" src="/prototype/images/logo.png" alt="Пушистый Завод" width="172" height="240">Пушистый&nbsp;Завод</a>'
    + '<nav class="site-menu">'
    + '<a href="/" data-m="home">Главная</a>'
    + '<div class="site-mega-wrap">'
    + '  <a href="/#products" class="site-mega-trigger" data-m="products">Что производим <span class="arr">▼</span></a>'
    + '  <div class="site-mega"><div class="inner">'
    + '    <a class="cat" href="/soft-toys/"><span class="i"><img src="/prototype/images/soft-toys-cutout.webp" alt="Мягкие игрушки" loading="lazy" decoding="async"></span><b>Мягкие игрушки</b><span class="d">Маскоты, символ года, брелоки, персонажи</span><span class="m">Перейти<i style="font-style:normal">→</i></span></a>'
    + '    <a class="cat" href="/pvc-figures/"><span class="i"><img src="/prototype/images/pvc-figures-cutout.webp" alt="Пластиковые фигурки из ПВХ" loading="lazy" decoding="async"></span><b>Пластиковые фигурки из ПВХ</b><span class="d">Фигурки, брелоки, флешки, джибитсы</span><span class="m">Перейти<i style="font-style:normal">→</i></span></a>'
    + '    <a class="cat" href="/soft-goods/"><span class="i"><img src="/prototype/images/soft-goods-cutout.webp" alt="Мягкая продукция" loading="lazy" decoding="async"></span><b>Мягкая продукция</b><span class="d">Рюкзаки, тапочки, подушки, аксессуары</span><span class="m">Перейти<i style="font-style:normal">→</i></span></a>'
    + '  </div></div>'
    + '</div>'
    + '<a href="/works/" data-m="works">Наши работы</a>'
    + '<a href="/production/" data-m="production">Производство</a>'
    + '<a href="/news/" data-m="news">Новости</a>'
    + '<a href="/kontakty/" data-m="contacts">Контакты</a>'
    + '</nav>'
    + '<div class="site-cta">'
    + '<div class="site-contact">'
    + '  <a class="site-phone" href="tel:' + PHONE_TEL + '">' + PHONE_HUMAN + '</a>'
    + '  <div class="msgs">'
    + '    <a class="msg tg" href="https://t.me/pushistyzavod" target="_blank" rel="noopener" title="Написать в Telegram" aria-label="Telegram"><img src="/prototype/images/icons/telegram-round.webp" alt="Telegram"></a>'
    + '    <a class="msg max" href="https://max.ru/u/f9LHodD0cOLjuWOR1SsDIN794rJlGLqPMl0gt5SKbQteDHtw8cpKC07Blno" target="_blank" rel="noopener" title="Написать в MAX" aria-label="MAX"><img src="/prototype/images/icons/max-round.webp" alt="MAX"></a>'
    + '    <a class="msg vk" href="https://vk.com/pushistyzavod" target="_blank" rel="noopener" title="Мы во ВКонтакте" aria-label="ВКонтакте"><img src="/prototype/images/icons/vk-round.webp" alt="ВКонтакте"></a>'
    + '    <a class="msg mail" href="mailto:' + EMAIL + '" title="Написать на почту" aria-label="E-mail"><img src="/prototype/images/icons/mail-round.webp" alt="E-mail"></a>'
    + '  </div>'

    + '</div>'
    + '<a class="site-btn" href="/#cta">Рассчитать заказ</a>'
    + '<button class="site-burger" aria-label="Меню">☰</button>'
    + '</div>'

    + '</div></header>';

  var year = new Date().getFullYear();
  var footer =
    '<footer class="site-footer"><div class="wrap">'
    + '<div class="cols">'
    + '  <div class="brand"><img class="flogo" src="/prototype/images/logo.png" alt="Пушистый Завод" width="172" height="240"><b>Пушистый Завод</b><p>Фабрика полного цикла по производству мягких и пластиковых изделий на заказ для бизнеса. Опт от 100 штук, работа с юрлицами по договору.</p></div>'
    + '  <div><h4>Продукция</h4>'
    + '    <a href="/soft-toys/">Мягкие игрушки</a>'
    + '    <a href="/pvc-figures/">Пластиковые фигурки из ПВХ</a>'
    + '    <a href="/soft-goods/">Мягкая продукция</a>'
    + '  </div>'
    + '  <div><h4>Компания</h4>'
    + '    <a href="/production/">Наше производство</a>'
    + '    <a href="/works/">Наши работы</a>'
    + '    <a href="/news/">Новости</a>'
    + '    <a href="/privacy/">Политика конфиденциальности</a>'
    + '  </div>'
    + '  <div><h4>Контакты</h4>'
    + '    <a href="tel:' + PHONE_TEL + '">' + PHONE_HUMAN + '</a>'
    + '    <a href="mailto:' + EMAIL + '">' + EMAIL + '</a>'
    + '    <div class="sochead">Мы в мессенджерах и соцсетях:</div>'
    + '    <div class="socials">'
    + '      <a href="https://t.me/pushistyzavod" target="_blank" rel="noopener" title="Telegram" aria-label="Telegram"><img src="/prototype/images/icons/telegram-round.webp" alt="Telegram"></a>'
    + '      <a href="https://max.ru/u/f9LHodD0cOLjuWOR1SsDIN794rJlGLqPMl0gt5SKbQteDHtw8cpKC07Blno" target="_blank" rel="noopener" title="MAX" aria-label="MAX"><img src="/prototype/images/icons/max-round.webp" alt="MAX"></a>'
    + '      <a href="https://vk.com/pushistyzavod" target="_blank" rel="noopener" title="ВКонтакте" aria-label="ВКонтакте"><img src="/prototype/images/icons/vk-round.webp" alt="ВКонтакте"></a>'
    + '      <a href="mailto:' + EMAIL + '" title="Написать на почту" aria-label="E-mail"><img src="/prototype/images/icons/mail-round.webp" alt="E-mail"></a>'
    + '    </div>'

    + '    <a class="btn-inline" href="/#cta">Оставить заявку</a>'
    + '  </div>'

    + '</div>'
    + '<div class="legal">'
    + '  <span>© ' + year + ' Пушистый Завод. Производство на заказ. Все права защищены.</span>'
    + '  <span>ИП Цыренов Тимур Борисович · ИНН 031320564462 · ОГРНИП 323030000049231 · <a href="/privacy/">Политика конфиденциальности</a></span>'
    + '</div>'
    + '</div></footer>';

  var drawer =
    '<div class="site-backdrop"></div>'
    + '<aside class="site-drawer">'
    + '<div class="d-head"><img src="/prototype/images/logo.png" alt="Пушистый Завод" width="172" height="240"><button class="d-close" aria-label="Закрыть меню">✕</button></div>'
    + '<nav>'
    + '<a href="/">Главная</a>'
    + '<a class="d-label">Что производим</a>'
    + '<a class="sub" href="/soft-toys/"><img src="/prototype/images/soft-toys-cutout.webp" alt="">Мягкие игрушки</a>'
    + '<a class="sub" href="/pvc-figures/"><img src="/prototype/images/pvc-figures-cutout.webp" alt="">Пластиковые фигурки из ПВХ</a>'
    + '<a class="sub" href="/soft-goods/"><img src="/prototype/images/soft-goods-cutout.webp" alt="">Мягкая продукция</a>'
    + '<a href="/works/">Наши работы</a>'
    + '<a href="/production/">Производство</a>'
    + '<a href="/news/">Новости</a>'
    + '<a href="/kontakty/">Контакты</a>'
    + '</nav>'
    + '<div class="d-foot">'
    + '<a class="d-phone" href="tel:' + PHONE_TEL + '">' + PHONE_HUMAN + '</a>'
    + '<div class="d-msgs">'
    + '<a href="https://t.me/pushistyzavod" target="_blank" rel="noopener" aria-label="Telegram"><img src="/prototype/images/icons/telegram-round.webp" alt="Telegram"></a>'
    + '<a href="https://max.ru/u/f9LHodD0cOLjuWOR1SsDIN794rJlGLqPMl0gt5SKbQteDHtw8cpKC07Blno" target="_blank" rel="noopener" aria-label="MAX"><img src="/prototype/images/icons/max-round.webp" alt="MAX"></a>'
    + '<a href="https://vk.com/pushistyzavod" target="_blank" rel="noopener" aria-label="ВКонтакте"><img src="/prototype/images/icons/vk-round.webp" alt="ВКонтакте"></a>'
    + '<a href="mailto:' + EMAIL + '" aria-label="E-mail"><img src="/prototype/images/icons/mail-round.webp" alt="E-mail"></a>'
    + '</div>'
    + '<a class="d-btn" href="/#cta">Рассчитать заказ</a>'
    + '</div>'
    + '</aside>';

  function inject() {
    // 1) стиль
    if (!document.getElementById('site-chrome-css')) {
      var st = document.createElement('style');
      st.id = 'site-chrome-css';
      st.textContent = css;
      document.head.appendChild(st);
    }

    // 2) удаляем старые (разные на каждой странице) шапки/подвалы
    document.querySelectorAll('.topbar, header.nav, footer:not(.site-footer), .site-topbar, .site-header, .site-footer')
      .forEach(function (el) { el.parentNode && el.parentNode.removeChild(el); });

    // 3) вставляем единые
    document.body.insertAdjacentHTML('afterbegin', topbar + header);
    document.body.insertAdjacentHTML('beforeend', footer);
    document.body.insertAdjacentHTML('beforeend', drawer);
    document.body.insertAdjacentHTML('beforeend',
      '<div class="wlbox" id="wlbox"><button class="wl-close" aria-label="Закрыть">✕</button><button class="wl-nav wl-prev" aria-label="Предыдущее фото">‹</button><button class="wl-nav wl-next" aria-label="Следующее фото">›</button><div class="wl-in"><img id="wlImg" src="" alt=""><div class="wl-cap" id="wlCap"></div></div></div>');

    // 4) активный пункт меню
    var path = location.pathname;
    // «Главная» подсвечиваем только на главной; на посадочных раньше ошибочно горела она
    var key = (path === '/' || path === '/index.html') ? 'home' : '';
    if (/soft-toys|pvc-figures|soft-goods/.test(path)) key = 'products';
    else if (/works/.test(path)) key = 'works';
    else if (/production/.test(path)) key = 'production';
    else if (/news/.test(path)) key = 'news';
    else if (/kontakty/.test(path)) key = 'contacts';
    var act = document.querySelector('.site-menu [data-m="' + key + '"]');
    if (act) act.classList.add('active');

    // 5) тень при скролле
    var hdr = document.querySelector('.site-header');
    function onScroll() { hdr.classList.toggle('scrolled', window.scrollY > 8); }
    window.addEventListener('scroll', onScroll); onScroll();

    // 6) бургер — выезжающее мобильное меню
    var burger = document.querySelector('.site-burger');
    var drawerEl = document.querySelector('.site-drawer');
    var backdrop = document.querySelector('.site-backdrop');
    function setMenu(open) {
      drawerEl.classList.toggle('open', open);
      backdrop.classList.toggle('open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      burger.innerHTML = open ? '✕' : '☰';
    }
    if (burger && drawerEl && backdrop) {
      burger.addEventListener('click', function () { setMenu(!drawerEl.classList.contains('open')); });
      backdrop.addEventListener('click', function () { setMenu(false); });
      drawerEl.querySelector('.d-close').addEventListener('click', function () { setMenu(false); });
      // Закрываем меню по клику на ЛЮБУЮ ссылку дровера:
      // раньше обработчик стоял только на nav a[], поэтому кнопка
      // «Рассчитать заказ» (.d-btn в подвале дровера) меню не закрывала.
      drawerEl.querySelectorAll('a[href]').forEach(function (a) {
        a.addEventListener('click', function () { setMenu(false); });
      });
    }

    // 7) приближение фото в блоках «Примеры работ» / «Наши работы» — все устройства, свайп на мобильных
    var wl = document.getElementById('wlbox');
    var wlImg = document.getElementById('wlImg');
    var wlCap = document.getElementById('wlCap');
    var wlItems = [].slice.call(document.querySelectorAll('.works-grid .work'));
    var wlIdx = 0;
    function wlOpen(n) {
      if (!wlItems.length) return;
      wlIdx = (n + wlItems.length) % wlItems.length;
      var w = wlItems[wlIdx];
      var img = w.querySelector('.ph img');
      if (!img) return;
      wlImg.src = img.currentSrc || img.src;
      wlImg.alt = img.alt || '';
      var t = w.querySelector('.cap b');
      wlCap.textContent = (t ? t.textContent : '') + (wlItems.length > 1 ? '  ·  ' + (wlIdx + 1) + ' / ' + wlItems.length : '');
      wl.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function wlClose() { wl.classList.remove('open'); document.body.style.overflow = ''; }
    wlItems.forEach(function (w, n) {
      w.style.cursor = 'zoom-in';
      w.addEventListener('click', function () { wlOpen(n); });
    });
    wl.querySelector('.wl-close').addEventListener('click', wlClose);
    wl.addEventListener('click', function (e) { if (e.target === wl) wlClose(); });
    wl.querySelector('.wl-prev').addEventListener('click', function (e) { e.stopPropagation(); wlOpen(wlIdx - 1); });
    wl.querySelector('.wl-next').addEventListener('click', function (e) { e.stopPropagation(); wlOpen(wlIdx + 1); });
    document.addEventListener('keydown', function (e) {
      if (!wl.classList.contains('open')) return;
      if (e.key === 'Escape') wlClose();
      if (e.key === 'ArrowLeft') wlOpen(wlIdx - 1);
      if (e.key === 'ArrowRight') wlOpen(wlIdx + 1);
    });
    var wlX = null;
    wl.addEventListener('touchstart', function (e) { wlX = e.touches[0].clientX; }, { passive: true });
    wl.addEventListener('touchend', function (e) {
      if (wlX === null) return;
      var dx = e.changedTouches[0].clientX - wlX;
      if (Math.abs(dx) > 40) wlOpen(dx < 0 ? wlIdx + 1 : wlIdx - 1);
      wlX = null;
    }, { passive: true });
  }

  // ---------- Отправка форм на бэкенд ----------
  // Раньше формы просто показывали alert («демо-макет») и заявки никуда не уходили.
  function initForms() {
    var forms = document.querySelectorAll('form[data-api-form]');
    Array.prototype.forEach.call(forms, function (form) {
      if (form.dataset.bound === '1') return;
      form.dataset.bound = '1';

      // Honeypot-поле против ботов (невидимо для людей) + метка времени (time-trap)
      var hp = document.createElement('input');
      hp.type = 'text';
      hp.name = 'website';
      hp.tabIndex = -1;
      hp.setAttribute('autocomplete', 'off');
      hp.setAttribute('aria-hidden', 'true');
      hp.style.cssText = 'position:absolute;left:-9999px;top:-9999px;height:1px;width:1px;opacity:0';
      form.appendChild(hp);
      var formT0 = Date.now();

      var status = document.createElement('div');
      status.style.cssText = 'margin-top:12px;font-size:13.5px;line-height:1.4;display:none';
      form.appendChild(status);

      function show(text, ok) {
        status.textContent = text;
        status.style.color = ok ? '#1a9c5b' : '#d93025';
        status.style.display = 'block';
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();

        var btn = form.querySelector('button[type="submit"], button:not([type])');
        var oldText = btn ? btn.innerHTML : '';
        if (btn) { btn.disabled = true; btn.innerHTML = 'Отправляем…'; }

        var payload = {
          formName: form.getAttribute('data-form-name') || 'Форма сайта',
          formPage: location.pathname,
        };
        Array.prototype.forEach.call(form.elements, function (el) {
          if (!el.name || el.type === 'submit') return;
          payload[el.name] = el.value;
        });
        if (payload.product) {
          payload.message = 'Интересует: ' + payload.product;
        }
        // сколько секунд форма была открыта — по часам самого устройства
        payload._dt = Date.now() - formT0;

        // Клиентская валидация телефона и почты (не даём отправить с ошибкой)
        if (!/^[+\d][\d\s()\-]{6,20}$/.test(String(payload.phone || '').trim())) {
          show('Проверьте номер телефона — похоже, он указан с ошибкой.', false);
          if (btn) { btn.disabled = false; btn.innerHTML = oldText; }
          return;
        }
        if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(payload.email).trim())) {
          show('Проверьте адрес электронной почты.', false);
          if (btn) { btn.disabled = false; btn.innerHTML = oldText; }
          return;
        }

        fetch('/api/form', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
          .then(function (r) { return r.json(); })
          .then(function (d) {
            if (d && d.status === 'success') {
              show(d.message || 'Спасибо! Заявка отправлена — свяжемся с вами.', true);
              form.reset();
              // Цель Яндекс.Метрики: успешная отправка заявки (конверсия)
              try { if (window.ym) window.ym(95445006, 'reachGoal', 'form_success'); } catch (e) {}
            } else {
              show((d && d.message) || ('Не удалось отправить. Позвоните нам: ' + PHONE_HUMAN), false);
            }
          })
          .catch(function () {
            show('Нет связи с сервером. Позвоните нам: ' + PHONE_HUMAN, false);
          })
          .then(function () {
            if (btn) { btn.disabled = false; btn.innerHTML = oldText; }
          });
      });
    });
  }

  // ---------- Яндекс.Метрика (счётчик 95445006) ----------
  // tag.js подгружается асинхронно и не блокирует рендер страницы.
  function initMetrika() {
    var MID = 95445006;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t); a = e.getElementsByTagName(t)[0];
      k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js?id=' + MID, 'ym');
    window.ym(MID, 'init', {
      clickmap: true,        // карта кликов
      trackLinks: true,      // отслеживание переходов по ссылкам
      accurateTrackBounce: true, // точный показатель отказов
      webvisor: true         // вебвизор (запись действий посетителей)
    });
  }

  // ---------- Cookie-баннер (уведомление об использовании cookie) ----------
  // Показывается один раз; согласие запоминается в localStorage.
  function initCookie() {
    try { if (localStorage.getItem('ckConsent') === '1') return; } catch (e) {}
    var el = document.createElement('div');
    el.className = 'ckbox';
    el.setAttribute('role', 'dialog');
    el.innerHTML =
      '<span><svg width="1.2em" height="1.2em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="flex:none;vertical-align:-0.2em;margin-right:.35em"><circle cx="12" cy="12" r="9"/><path d="M8.5 9h.01M14.5 8h.01M9.5 14.5h.01M15 14h.01M12 11.5h.01"/></svg>Мы используем cookie и Яндекс.Метрику для анализа посещаемости и улучшения сайта. '
      + 'Продолжая пользоваться сайтом, вы соглашаетесь с <a href="/privacy/">Политикой конфиденциальности</a>.</span>'
      + '<button class="ck-ok" type="button">Принять</button>';
    document.body.appendChild(el);
    setTimeout(function () { el.classList.add('show'); syncContactWidget(); }, 900);
    el.querySelector('.ck-ok').addEventListener('click', function () {
      try { localStorage.setItem('ckConsent', '1'); } catch (e) {}
      el.classList.remove('show');
      syncContactWidget();
      setTimeout(function () { el.parentNode && el.parentNode.removeChild(el); }, 350);
    });
  }

  // ---------- Карусель «Наши новые работы» (бегущая строка круглых фото) ----------
  function initNewWorks() {
    // показываем на всех страницах, где есть hero-блок (главная, категории, посадочные и т.д.),
    // кроме статей и новостей: там карусель вставала между заголовком и текстом
    if (/^\/(news|kontakty)\//.test(location.pathname)) return;
    var anchor = document.querySelector('.hero, .chero');
    if (!anchor) return;
    var base = '/prototype/images/works/carousel/';
    var imgs = [];
    for (var i = 1; i <= 21; i++) { imgs.push('toy-' + (i < 10 ? '0' + i : i) + '.webp'); }
    var items = imgs.map(function (f) { return '<img src="' + base + f + '?v=20261218" alt="Пример работы фабрики «Пушистый Завод»" loading="lazy" decoding="async">'; }).join('');
    var html = '<section class="nworks" aria-label="Наши новые работы"><div class="nworks-bar">Наши новые работы</div>'
      + '<div class="nworks-view"><div class="nworks-track">' + items + items + '</div></div></section>';
    anchor.insertAdjacentHTML('afterend', html);
  }

  // ---------- Цели Метрики: клики по телефону, почте и мессенджерам ----------
  // Чтобы цели появились в отчётах, создайте в Метрике цели типа «JavaScript-событие»
  // с идентификаторами phone_click, email_click, messenger_click.
  function initClickGoals() {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      var goal = /^tel:/.test(href) ? 'phone_click'
        : /^mailto:/.test(href) ? 'email_click'
        : /(t\.me|wa\.me|max\.ru|vk\.com)\//.test(href) ? 'messenger_click' : '';
      if (!goal) return;
      try { if (window.ym) window.ym(95445006, 'reachGoal', goal); } catch (err) {}
    });
  }

  // ---------- Правки адаптивности, общие для всех страниц ----------
  function initResponsiveFixes() {
    var st = document.createElement('style');
    st.textContent = ''
      // шапка на телефонах была на 2px шире экрана — страница ездила вбок
      + '@media(max-width:560px){.site-header .wrap{padding:0 12px;gap:8px}.site-logo{flex:0 1 auto;min-width:0}.site-cta{gap:6px}}'
      // длинные слова в заголовках и подписях переносятся, а не вылезают за экран
      + '@media(max-width:600px){h1,h2,h3{overflow-wrap:anywhere}h2{font-size:25px}.cap b{overflow-wrap:anywhere;hyphens:auto}}'
      + '@media(max-width:420px){h2{font-size:22px}}'
      // самые узкие экраны (320px): кнопки переносят текст, карточки в сетке могут сжиматься
      + '@media(max-width:380px){.btn{white-space:normal;text-align:center;max-width:100%}.grid>*{min-width:0}}'
      // шрифт меньше 16px в полях заставляет iPhone увеличивать страницу при вводе
      + '@media(max-width:900px){input,textarea,select{font-size:16px!important}}'
      // подписи в сетке работ на телефоне
      + '@media(max-width:600px){.cap b{font-size:14px}}'
      // Шапка на ноутбуках: на ширине 1041–1440px меню не помещалось и наезжало на логотип и телефон.
      // До 1200px показываем кнопку меню, как на планшете; до 1560px делаем меню компактнее;
      // до 1420px телефон переносим из шапки в верхнюю тёмную строку.
      + '@media(min-width:1041px) and (max-width:1200px){.site-menu{display:none}.site-contact{display:none}.site-burger{display:inline-flex;align-items:center;justify-content:center}.site-cta{margin-left:auto;gap:10px}}'
      + '@media(min-width:1201px) and (max-width:1560px){.site-logo{font-size:19px;gap:9px}.site-logo .logo-pic{height:40px}.site-menu{font-size:14.5px}.site-menu>a,.site-mega-trigger{padding:10px 8px}.site-menu>a::after{left:8px;right:8px}.site-contact .msgs{display:none}}'
      + '@media(min-width:1201px) and (max-width:1420px){.site-contact{display:none}}'
      + '.site-topbar .tb-right a.tb-phone{display:none;font-weight:600;opacity:1;color:#fff}'
      + '@media(min-width:1041px) and (max-width:1420px){.site-topbar .tb-right a.tb-phone{display:inline-flex}}'
      // с телефоном верхняя строка на узких ноутбуках не помещалась в одну линию — убираем слоган слева
      + '@media(min-width:1041px) and (max-width:1280px){.site-topbar .tb-left{display:none}}';
    document.head.appendChild(st);

    var tb = document.querySelector('.site-topbar .tb-right');
    if (tb && !tb.querySelector('.tb-phone')) {
      var ph = document.createElement('a');
      ph.className = 'tb-phone';
      ph.href = 'tel:' + PHONE_TEL;
      ph.textContent = PHONE_HUMAN;
      tb.insertBefore(ph, tb.firstChild);
    }
  }

  // ---------- Оформление: цветные фоны секций вместо бело-серых ----------
  // Серые секции (#f7f9fd, #f8fafd, #fafaff) на экране сливались с белыми в один фон.
  // Делаем их нежными градиентами фирменных голубого, розового и персикового,
  // а карточкам добавляем мягкую тень, чтобы они выделялись на цветном фоне.
  function initDesign() {
    var tintA = 'radial-gradient(900px 480px at 0% 0%,rgba(99,154,238,.22),rgba(99,154,238,0) 62%),'
      + 'radial-gradient(900px 480px at 100% 100%,rgba(255,96,153,.17),rgba(255,96,153,0) 62%),#f1f5ff';
    var tintB = 'radial-gradient(900px 480px at 100% 0%,rgba(255,170,120,.22),rgba(255,170,120,0) 62%),'
      + 'radial-gradient(900px 480px at 0% 100%,rgba(255,96,153,.15),rgba(255,96,153,0) 62%),#fff4ee';
    var st = document.createElement('style');
    st.textContent = ''
      + 'section.soft{background:' + tintA + ';border-color:transparent}'
      + 'section.soft:nth-of-type(even){background:' + tintB + '}'
      + 'section[style*="background:#f7f9fd"],section[style*="background:#fafaff"],section.clients{background:' + tintA + '!important}'
      + 'section#cost,section#certs{background:' + tintB + '!important}'
      + '.why{background:linear-gradient(135deg,#e8f0ff 0%,#f3efff 48%,#ffeef5 100%)!important}'
      + '.pagehead{background:linear-gradient(120deg,#e7f0ff 0%,#f4eeff 55%,#ffeef6 100%)!important}'
      + '.card6,.card,.step,.work,.review,.post,.case,.item,.shop,.rel,.hub-card{box-shadow:0 14px 34px -22px rgba(40,60,130,.35);border-color:rgba(99,154,238,.14)}';
    document.head.appendChild(st);
  }

  // ---------- Плавающий виджет контактов (правый нижний угол) ----------
  // Круглая кнопка; по нажатию снизу вверх раскрываются телефон, почта, VK, Telegram и MAX.
  // Повторное нажатие, клик мимо или Esc — закрывают. Пока виден cookie-баннер,
  // виджет поднимается над ним (syncContactWidget вызывается из initCookie).
  function syncContactWidget() {
    var w = document.getElementById('cw');
    if (!w) return;
    var ck = document.querySelector('.ckbox.show');
    w.style.setProperty('--cw-lift', ck ? ck.offsetHeight + 'px' : '0px');
  }
  function initContactWidget() {
    if (document.getElementById('cw')) return;
    var svg = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
    var items = [
      { cls: 'tel', href: 'tel:+79896051010', label: '+7 (989) 605-10-10', title: 'Позвонить',
        d: 'M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.02l-2.2 2.2z' },
      { cls: 'mail', href: 'mailto:info@pushistyzavod.ru', label: 'info@pushistyzavod.ru', title: 'Написать на почту',
        d: 'M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zm0 4.25l-8 5-8-5V6l8 5 8-5v2.25z' },
      { cls: 'vk', href: 'https://vk.com/pushistyzavod', label: 'ВКонтакте', title: 'Мы во ВКонтакте', ext: true,
        d: 'M12.77 17.29c-5.47 0-8.59-3.75-8.72-9.99h2.74c.09 4.58 2.11 6.52 3.71 6.92V7.3h2.58v3.95c1.58-.17 3.24-1.97 3.8-3.95h2.58c-.43 2.44-2.23 4.24-3.51 4.98 1.28.6 3.33 2.17 4.11 5.01h-2.84c-.61-1.9-2.13-3.37-4.14-3.57v3.57h-.31z' },
      { cls: 'tg', href: 'https://t.me/pushistyzavod', label: 'Telegram', title: 'Написать в Telegram', ext: true,
        d: 'M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z' },
      { cls: 'max', href: 'https://max.ru/u/f9LHodD0cOLjuWOR1SsDIN794rJlGLqPMl0gt5SKbQteDHtw8cpKC07Blno', label: 'MAX', title: 'Написать в MAX', ext: true,
        img: '/prototype/images/icons/max-round.webp' },
    ];
    var st = document.createElement('style');
    st.textContent = ''
      + '.cw{--cw-lift:0px;position:fixed;right:20px;bottom:calc(20px + var(--cw-lift) + env(safe-area-inset-bottom,0px));z-index:280;display:flex;flex-direction:column;align-items:flex-end;gap:12px;font-family:inherit;transition:bottom .3s}'
      + '.cw-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;align-items:flex-end;gap:12px;pointer-events:none}'
      + '.cw-list li{opacity:0;transform:translateY(16px) scale(.6);transition:opacity .2s,transform .25s cubic-bezier(.3,1.4,.5,1)}'
      + '.cw.open .cw-list{pointer-events:auto}'
      + '.cw.open .cw-list li{opacity:1;transform:none}'
      + '.cw.open .cw-list li:nth-last-child(1){transition-delay:0s}.cw.open .cw-list li:nth-last-child(2){transition-delay:.04s}.cw.open .cw-list li:nth-last-child(3){transition-delay:.08s}.cw.open .cw-list li:nth-last-child(4){transition-delay:.12s}.cw.open .cw-list li:nth-last-child(5){transition-delay:.16s}'
      + '.cw-item{display:flex;align-items:center;gap:10px;text-decoration:none;margin-right:5px}'
      + '.cw-ic{width:50px;height:50px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 10px 24px -10px rgba(20,30,80,.55);transition:transform .15s}'
      + '.cw-ic svg{width:24px;height:24px;fill:currentColor}'
      + '.cw-item:hover .cw-ic,.cw-item:focus-visible .cw-ic{transform:scale(1.08)}'
      + '.cw-ic img{width:100%;height:100%;display:block;border-radius:50%}.cw-max .cw-ic{background:#4a90ef}'
      + '.cw-tel .cw-ic{background:#22b573}.cw-mail .cw-ic{background:#639aee}.cw-vk .cw-ic{background:#0077ff}.cw-tg .cw-ic{background:#229ed9}'
      + '.cw-lbl{background:#fff;color:#22242b;font-size:13.5px;font-weight:600;line-height:1;padding:9px 13px;border-radius:12px;box-shadow:0 8px 24px -12px rgba(20,30,80,.45);white-space:nowrap;opacity:0;transform:translateX(6px);transition:.15s;pointer-events:none}'
      + '.cw-item:hover .cw-lbl,.cw-item:focus-visible .cw-lbl{opacity:1;transform:none}'
      + '.cw-btn{position:relative;width:60px;height:60px;border-radius:50%;border:none;cursor:pointer;color:#fff;background:linear-gradient(135deg,#ff6099,#8d7ff0 55%,#639aee);box-shadow:0 14px 30px -10px rgba(255,96,153,.65);display:flex;align-items:center;justify-content:center;padding:0;-webkit-tap-highlight-color:transparent;transition:transform .2s}'
      + '.cw-btn:hover{transform:scale(1.05)}'
      + '.cw-btn:focus-visible{outline:3px solid rgba(99,154,238,.5);outline-offset:3px}'
      + '.cw-btn svg{position:absolute;width:28px;height:28px;fill:currentColor;transition:transform .25s,opacity .2s}'
      + '.cw-btn .cw-x{opacity:0;transform:rotate(-90deg) scale(.5)}'
      + '.cw.open .cw-btn .cw-chat{opacity:0;transform:rotate(90deg) scale(.5)}'
      + '.cw.open .cw-btn .cw-x{opacity:1;transform:none}'
      + '.cw-btn::before{content:"";position:absolute;inset:0;border-radius:50%;background:inherit;z-index:-1;animation:cwPulse 2.4s ease-out infinite}'
      + '.cw.open .cw-btn::before{animation:none;opacity:0}'
      + '@keyframes cwPulse{0%{transform:scale(1);opacity:.55}80%,100%{transform:scale(1.55);opacity:0}}'
      + '@media(prefers-reduced-motion:reduce){.cw-btn::before{animation:none}.cw-list li,.cw-btn svg{transition:none}}'
      // на телефонах подписи видны сразу — наведения мышью там нет
      + '@media(hover:none),(max-width:600px){.cw{right:14px;bottom:calc(14px + var(--cw-lift) + env(safe-area-inset-bottom,0px))}.cw-btn{width:56px;height:56px}.cw-ic{width:48px;height:48px}.cw-lbl{opacity:1;transform:none}.cw-item{margin-right:4px}}'
      // на телефоне при открытом меню слегка затемняем страницу — подписи читаются лучше
      + '@media(hover:none),(max-width:600px){.cw::before{content:"";position:fixed;inset:0;background:rgba(15,18,30,.28);opacity:0;pointer-events:none;transition:opacity .2s;z-index:-1}.cw.open::before{opacity:1}}'
      + '@media print{.cw{display:none}}';
    document.head.appendChild(st);

    var wrap = document.createElement('div');
    wrap.className = 'cw';
    wrap.id = 'cw';
    wrap.innerHTML = '<ul class="cw-list" id="cw-list" aria-label="Связаться с нами">'
      + items.map(function (it) {
        return '<li><a class="cw-item cw-' + it.cls + '" href="' + it.href + '" title="' + it.title + '" aria-label="' + it.title + ': ' + it.label + '"'
          + (it.ext ? ' target="_blank" rel="noopener"' : '') + ' tabindex="-1">'
          + '<span class="cw-lbl">' + it.label + '</span><span class="cw-ic">' + (it.img ? '<img src="' + it.img + '" alt="" width="50" height="50">' : svg(it.d)) + '</span></a></li>';
      }).join('')
      + '</ul>'
      + '<button class="cw-btn" type="button" aria-expanded="false" aria-controls="cw-list" aria-label="Открыть контакты">'
      + '<svg class="cw-chat" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.48 3 2 6.92 2 11.75c0 2.58 1.28 4.9 3.32 6.5L4.5 21.5l3.9-1.9c1.12.33 2.33.5 3.6.5 5.52 0 10-3.92 10-8.75S17.52 3 12 3zM7.5 13a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm4.5 0a1.25 1.25 0 110-2.5A1.25 1.25 0 0112 13zm4.5 0a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5z"/></svg>'
      + '<svg class="cw-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.3 5.71a1 1 0 00-1.41 0L12 10.59 7.11 5.7A1 1 0 105.7 7.11L10.59 12 5.7 16.89a1 1 0 101.41 1.41L12 13.41l4.89 4.89a1 1 0 001.41-1.41L13.41 12l4.89-4.89a1 1 0 000-1.4z"/></svg>'
      + '</button>';
    document.body.appendChild(wrap);

    var btn = wrap.querySelector('.cw-btn');
    var links = wrap.querySelectorAll('.cw-item');
    function setOpen(open) {
      wrap.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Закрыть контакты' : 'Открыть контакты');
      for (var i = 0; i < links.length; i++) links[i].tabIndex = open ? 0 : -1;
    }
    for (var j = 0; j < links.length; j++) links[j].addEventListener('click', function () { setTimeout(function () { setOpen(false); }, 150); });
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!wrap.classList.contains('open'));
    });
    document.addEventListener('click', function (e) {
      if (wrap.classList.contains('open') && !wrap.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrap.classList.contains('open')) { setOpen(false); btn.focus(); }
    });
    syncContactWidget();
  }

  function start() {
    inject();
    initDesign();
    initResponsiveFixes();
    initForms();
    initClickGoals();
    initMetrika();
    initCookie();
    initContactWidget();
    initNewWorks();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

