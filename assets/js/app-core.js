/* 维他星 · 应用核心：路由、外壳、弹窗、事件总线与通用交互 */
(function (root) {
  'use strict';
  const VS = root.VS = root.VS || {};
  const D = root.VITA_DATA, E = root.VitaEngine, store = root.VitaStore, U = root.VitaUI;
  const { esc, attr, icon: ic } = U;
  const FILE_MODE = location.protocol === 'file:';
  // 只有本地 server.mjs 会注入该 meta 并启用清爽路径；GitHub Pages / 任意静态托管 / file:// 走 hash 路由，
  // 这样项目部署在 https://<user>.github.io/<repo>/ 这样的子路径下也不会丢失资源或刷新 404。
  const HISTORY_MODE = !!document.querySelector('meta[name="vita-routing"][content="history"]');
  const HASH_MODE = !HISTORY_MODE;

  store.load();
  const S = () => store.getState();
  VS.S = S;
  VS.D = D; VS.E = E; VS.store = store; VS.U = U;
  VS.FILE_MODE = FILE_MODE;
  VS.HISTORY_MODE = HISTORY_MODE;
  VS.HASH_MODE = HASH_MODE;
  VS.pages = {};
  VS.actions = {};
  VS.forms = {};

  const today = E.todayISO();
  const ui = VS.ui = {
    menuOpen: false, modal: null, lastFocus: null, routeToken: 0, toastTimer: null,
    assessment: null, lastResult: null, resultQueryId: null,
    diet: { mode: 'day', activeDate: today, weekAnchor: E.weekStartISO(today), picker: { query: '', category: 'all' }, profile: { ...S().profile } },
    vitaminFilter: 'all', articleCategory: '全部', historyTab: 'assessments', diary: null, admin: { entered: false, tab: 'overview', feedbackFilter: 'all' },
    feedback: { type: '使用建议', topic: '', message: '', contact: '', agree: false },
    foodFeedback: { topic: '', message: '' }, checkedQuestions: {}, shoppingChecks: {},
  };

  function readLocalJson(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
  }
  function writeLocalJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage may be blocked */ }
  }
  VS.readLocalJson = readLocalJson; VS.writeLocalJson = writeLocalJson;
  ui.shoppingChecks = readLocalJson('vitaminStar.shopping.v1', {});
  ui.checkedQuestions = readLocalJson('vitaminStar.questions.v1', {});

  VS.url = (path) => HASH_MODE ? '#' + path : path;
  VS.link = (path, label, cls = '', extra = '') => `<a class="${cls}" href="${attr(VS.url(path))}" data-link data-path="${attr(path)}" ${extra}>${label}</a>`;

  function parseLocation() {
    const raw = HASH_MODE ? (location.hash.slice(1) || '/') : (location.pathname + location.search + location.hash);
    let u;
    try { u = new URL(raw, 'http://vita.local'); } catch { u = new URL('/', 'http://vita.local'); }
    let path = u.pathname.replace(/\/+$/, '') || '/';
    return { path, parts: path.split('/').filter(Boolean), query: u.searchParams, full: raw, hash: u.hash };
  }
  VS.parseLocation = parseLocation;

  // ---------- 弹窗、提示 ----------
  function modalRoot() { return document.getElementById('modal-root'); }
  function toastRoot() { return document.getElementById('toast-root'); }

  function openModal({ title = '', eyebrow = '', iconName = 'sparkles', iconTone = '', body = '', footer = '', size = 'md', onClose = null, label = '' }) {
    if (!ui.modal) ui.lastFocus = document.activeElement;
    ui.modal = { title, eyebrow, iconName, iconTone, body, footer, size, onClose, label };
    renderModal();
  }
  function closeModal(fromNavigation = false) {
    const m = ui.modal;
    if (!m) return;
    ui.modal = null;
    const mr = modalRoot();
    if (mr) mr.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (!fromNavigation && m.onClose) { try { m.onClose(); } catch (err) { console.warn(err); } }
    if (ui.lastFocus && typeof ui.lastFocus.focus === 'function') {
      try { ui.lastFocus.focus({ preventScroll: true }); } catch { /* ignore */ }
    }
    ui.lastFocus = null;
  }
  function renderModal() {
    const m = ui.modal;
    const mr = modalRoot();
    if (!mr) return;
    if (!m) { mr.innerHTML = ''; document.body.classList.remove('modal-open'); return; }
    mr.innerHTML = `<div class="modal-backdrop" data-modal-backdrop>
      <section class="modal modal--${esc(m.size || 'md')}" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" aria-label="${attr(m.label || m.title || '对话框')}">
        <button type="button" class="modal__close" data-modal-close aria-label="关闭对话框">${ic('close', 20)}</button>
        <header class="modal__head">
          <span class="modal__icon ${attr(m.iconTone || '')}">${ic(m.iconName || 'sparkles', 26)}</span>
          <div class="modal__heading">
            ${m.eyebrow ? `<span class="eyebrow">${esc(m.eyebrow)}</span>` : ''}
            <h2 id="modal-title">${esc(m.title || '')}</h2>
          </div>
        </header>
        <div class="modal__body">${m.body}</div>
        ${m.footer ? `<footer class="modal__foot">${m.footer}</footer>` : ''}
      </section>
    </div>`;
    document.body.classList.add('modal-open');
    const dialog = mr.querySelector('.modal');
    if (dialog) {
      if (m.label) dialog.setAttribute('aria-label', m.label);
      const focusTarget = dialog.querySelector('[autofocus], input:not([type="hidden"]), select, textarea, button:not([data-modal-close])') || dialog;
      requestAnimationFrame(() => { try { focusTarget.focus({ preventScroll: true }); } catch { /* ignore */ } });
    }
  }
  VS.openModal = openModal; VS.closeModal = closeModal; VS.renderModal = renderModal;

  function confirmModal({ title = '确认操作', message = '', confirmLabel = '确认', cancelLabel = '再想想', tone = 'primary', iconName = 'info', onConfirm }) {
    const btnClass = tone === 'danger' ? 'btn btn--danger' : 'btn btn--primary';
    openModal({
      title, eyebrow: '请确认', iconName, iconTone: tone === 'danger' ? 'tone-danger' : '',
      body: `<div class="confirm-text">${message}</div>`,
      footer: `<button type="button" class="btn btn--ghost" data-modal-close>${esc(cancelLabel)}</button>
        <button type="button" class="${btnClass}" data-confirm-yes>${esc(confirmLabel)}</button>`,
    });
    const btn = modalRoot().querySelector('[data-confirm-yes]');
    if (btn) {
      btn.addEventListener('click', () => {
        closeModal();
        if (typeof onConfirm === 'function') onConfirm();
      }, { once: true });
    }
  }
  VS.confirmModal = confirmModal;

  function toast(message, tone = 'ok') {
    const tr = toastRoot();
    if (!tr) return;
    const iconName = tone === 'warn' ? 'alertTriangle' : tone === 'info' ? 'info' : 'check';
    tr.innerHTML = `<div class="toast toast--${attr(tone)}" role="status">${ic(iconName, 18)}<span>${esc(message)}</span></div>`;
    tr.classList.add('is-visible');
    clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(() => { tr.classList.remove('is-visible'); }, 3200);
  }
  VS.toast = toast;
  function hideToast() {
    clearTimeout(ui.toastTimer);
    const tr = toastRoot();
    if (tr) tr.classList.remove('is-visible');
    setTimeout(() => { if (tr && !tr.classList.contains('is-visible')) tr.innerHTML = ''; }, 260);
  }

  function ensureConsentThen(fn) {
    if (store.hasConsent()) { fn(); return; }
    openModal({
      title: '保存前，先征得你的同意', eyebrow: '隐私小约定', iconName: 'shield', iconTone: 'tone-green', size: 'sm',
      body: `<div class="consent-body">
        <p>接下来要保存的是你的<strong>健康相关记录</strong>（例如饮食、日晒、症状或提醒）。在保存前，需要你明确同意：</p>
        <ul class="tick-list">
          <li>${ic('check',16)} 这些内容只保存在<strong>当前浏览器本机</strong>，不会上传到服务器。</li>
          <li>${ic('check',16)} 仅用于向你展示记录、估算和提醒，不用于广告或诊断。</li>
          <li>${ic('check',16)} 你可以随时在「我的记录 → 隐私与数据」导出或删除。</li>
        </ul>
        <label class="check-line"><input type="checkbox" id="quick-consent-check"> <span>我已阅读并同意<a href="${attr(VS.url('/privacy'))}" data-link data-path="/privacy" class="text-link">《隐私政策》</a>，同意在本机保存上述信息。</span></label>
        <p class="form-error" id="quick-consent-error" hidden>请先勾选同意，才能继续保存。</p>
      </div>`,
      footer: `<button type="button" class="btn btn--ghost" data-modal-close>暂不保存</button>
        <button type="button" class="btn btn--primary" id="quick-consent-btn">同意并继续</button>`,
    });
    const btn = modalRoot().querySelector('#quick-consent-btn');
    if (btn) {
      const handler = () => {
      const chk = modalRoot().querySelector('#quick-consent-check');
      const err = modalRoot().querySelector('#quick-consent-error');
      if (!chk || !chk.checked) { if (err) err.hidden = false; return; }
      btn.removeEventListener('click', handler);
      store.grantConsent();
      closeModal();
      toast('已记录你的同意，本次只保存在本机。');
      fn();
      };
      btn.addEventListener('click', handler);
      const chk = modalRoot().querySelector('#quick-consent-check');
      if (chk) chk.addEventListener('change', () => { const err = modalRoot().querySelector('#quick-consent-error'); if (err && chk.checked) err.hidden = true; });
    }
  }
  VS.ensureConsentThen = ensureConsentThen;

  // ---------- 导航 ----------
  function closeMenu() {
    ui.menuOpen = false;
    const menu = document.getElementById('mobile-menu');
    const backdrop = document.getElementById('menu-backdrop');
    const btn = document.getElementById('menu-toggle');
    if (menu) { menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true'); }
    if (backdrop) backdrop.classList.remove('is-open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  }
  function go(path, opts = {}) {
    if (ui.modal) closeModal(true);
    closeMenu();
    hideToast();
    if (HASH_MODE) {
      const target = '#' + path;
      if (location.hash === target) { renderCurrent({ scroll: !opts.keepScroll }); }
      else if (opts.replace) { location.replace(target); }
      else { location.hash = target; }
    } else {
      if (opts.replace) history.replaceState({}, '', path); else history.pushState({}, '', path);
      renderCurrent({ scroll: !opts.keepScroll });
    }
  }
  VS.go = go;

  function refreshCurrent(opts = {}) {
    renderCurrent({ scroll: false, sameRoute: true, ...opts });
  }
  VS.refreshCurrent = refreshCurrent;

  // ---------- 页面骨架 ----------
  const MAIN_NAV = [
    { key: 'home', path: '/', label: '首页', icon: 'home' },
    { key: 'vitamins', path: '/vitamins', label: '维生素图鉴', icon: 'book' },
    { key: 'assessment', path: '/assessment', label: '风险自测', icon: 'clipboard' },
    { key: 'diet', path: '/diet', label: '饮食探险', icon: 'apple' },
    { key: 'checks', path: '/checks', label: '检查与就医', icon: 'stethoscope' },
    { key: 'articles', path: '/articles', label: '营养小报', icon: 'file' },
    { key: 'history', path: '/history', label: '我的记录', icon: 'heart' },
  ];
  function activeMain(path) {
    if (path === '/') return 'home';
    if (path === '/vitamins' || path.startsWith('/vitamins/')) return 'vitamins';
    if (path === '/assessment' || path === '/result') return 'assessment';
    if (path === '/diet') return 'diet';
    if (path === '/checks') return 'checks';
    if (path === '/articles' || path.startsWith('/articles/')) return 'articles';
    if (path === '/history') return 'history';
    return '';
  }

  function buildHeader(path) {
    const active = activeMain(path);
    const nav = MAIN_NAV.map((n) => `<a class="nav-link ${active === n.key ? 'is-active' : ''}" href="${attr(VS.url(n.path))}" data-link data-path="${attr(n.path)}" ${active === n.key ? 'aria-current="page"' : ''}>${n.label}</a>`).join('');
    const due = store.dueReminders();
    return `
    <div class="emergency-ribbon" role="note" aria-label="紧急就医提示">
      <div class="container emergency-ribbon__inner">
        <span class="er-badge" aria-hidden="true">!</span>
        <p><strong>紧急提醒：</strong>如有胸痛、呼吸困难、晕厥、严重出血、突然视力下降、肢体无力、言语不清或意识异常，请<strong>立即拨打 120 / 前往急诊</strong>。</p>
        <button type="button" class="er-link" data-action="open-emergency">查看紧急信号 ${ic('arrowRight', 14)}</button>
      </div>
    </div>
    <header class="site-header" id="site-header">
      <div class="container header__inner">
        <a class="brand" href="${attr(VS.url('/'))}" data-link data-path="/" aria-label="维他星首页">
          <img src="assets/img/logo.svg" width="46" height="46" alt="">
          <span class="brand__text"><strong>维他星</strong><small>小小营养探险队</small></span>
        </a>
        <nav class="desktop-nav" aria-label="主导航">${nav}</nav>
        <div class="header__actions">
          <a class="btn btn--primary btn--small header__cta" href="${attr(VS.url('/assessment'))}" data-link data-path="/assessment">开始自测 ${ic('arrowRight', 14)}</a>
          <button type="button" class="menu-toggle" id="menu-toggle" data-action="toggle-menu" aria-label="打开导航菜单" aria-controls="mobile-menu" aria-expanded="false">${ic('menu', 24)}</button>
        </div>
      </div>
      ${due.length ? `<div class="due-banner"><div class="container due-banner__inner">${ic('clock', 16)}<span>你有 <strong>${due.length}</strong> 条复查提醒已到期。</span><button type="button" class="text-link" data-action="open-due-reminders">去看看 ${ic('arrowRight', 13)}</button></div></div>` : ''}
    </header>
    <div class="mobile-menu-backdrop" id="menu-backdrop" data-action="close-menu"></div>
    <aside class="mobile-menu" id="mobile-menu" aria-label="移动端导航" aria-hidden="true">
      <div class="mobile-menu__top">
        <span class="brand brand--menu"><img src="assets/img/logo.svg" width="42" height="42" alt=""><span class="brand__text"><strong>维他星</strong><small>小小营养探险队</small></span></span>
        <button type="button" class="icon-btn" data-action="toggle-menu" aria-label="关闭导航菜单">${ic('close', 22)}</button>
      </div>
      <nav class="mobile-menu__nav" aria-label="移动端主导航">
        ${MAIN_NAV.map((n) => `<a class="mobile-link ${active === n.key ? 'is-active' : ''}" href="${attr(VS.url(n.path))}" data-link data-path="${attr(n.path)}"><span class="mobile-link__icon">${ic(n.icon, 21)}</span><span>${n.label}</span>${active === n.key ? '<span class="mobile-link__dot"></span>' : ''}</a>`).join('')}
      </nav>
      <div class="mobile-menu__extra">
        <a href="${attr(VS.url('/about'))}" data-link data-path="/about">关于维他星</a>
        <a href="${attr(VS.url('/feedback'))}" data-link data-path="/feedback">意见与纠错</a>
        <a href="${attr(VS.url('/admin'))}" data-link data-path="/admin">管理后台（演示）</a>
      </div>
      <a class="btn btn--danger btn--wide" href="tel:120">${ic('phone', 17)} 紧急情况拨打 120</a>
      <p class="mobile-menu__note">内容仅供科普，不能替代专业诊疗。</p>
    </aside>`;
  }

  function buildFooter() {
    const shortSrc = { dri: '中国营养学会 DRIs（2023）', guide: '中国居民膳食指南（2022）', nihD: 'NIH ODS · 维生素D', nhsB12: 'NHS · 维生素B12/叶酸' };
    const srcLinks = ['dri', 'guide', 'nihD', 'nhsB12'].map((k) => `<li><a href="${attr(D.SOURCES[k].url)}" target="_blank" rel="noopener noreferrer">${esc(shortSrc[k])} ${ic('external',12)}</a></li>`).join('');
    return `<footer class="site-footer">
      <div class="container footer__grid">
        <div class="footer__brand">
          <a class="brand brand--footer" href="${attr(VS.url('/'))}" data-link data-path="/"><img src="assets/img/logo.svg" width="46" height="46" alt=""><span class="brand__text"><strong>维他星</strong><small>小小营养探险队</small></span></a>
          <p>把营养知识，变成每天的小发现。陪小朋友和全家人一起，好好吃饭、适量晒太阳、认真照顾自己。</p>
          <div class="footer__chips"><span>${ic('shield',14)} 不诊断</span><span>${ic('shield',14)} 不卖药</span><span>${ic('shield',14)} 不推荐补剂</span></div>
        </div>
        <div class="footer__col">
          <h3>探险地图</h3>
          <a href="${attr(VS.url('/vitamins'))}" data-link data-path="/vitamins">维生素图鉴</a>
          <a href="${attr(VS.url('/assessment'))}" data-link data-path="/assessment">风险自测</a>
          <a href="${attr(VS.url('/diet'))}" data-link data-path="/diet">饮食探险</a>
          <a href="${attr(VS.url('/checks'))}" data-link data-path="/checks">检查与就医</a>
          <a href="${attr(VS.url('/articles'))}" data-link data-path="/articles">营养小报</a>
        </div>
        <div class="footer__col">
          <h3>安全与帮助</h3>
          <button type="button" class="footer-linkbtn" data-action="open-emergency">紧急就医信号</button>
          <a href="${attr(VS.url('/history?tab=privacy'))}" data-link data-path="/history?tab=privacy">隐私与我的数据</a>
          <a href="${attr(VS.url('/feedback'))}" data-link data-path="/feedback">意见反馈与内容纠错</a>
          <a href="${attr(VS.url('/about'))}" data-link data-path="/about">关于维他星</a>
          <a href="${attr(VS.url('/disclaimer'))}" data-link data-path="/disclaimer">免责声明</a>
          <a href="${attr(VS.url('/privacy'))}" data-link data-path="/privacy">隐私政策</a>
        </div>
        <div class="footer__col footer__col--wide">
          <h3>内容依据与审核说明</h3>
          <p class="footer__small">更新日期：${esc(D.META.updatedAt)}<br>审核依据：公开权威资料整理；尚未经执业医师逐条临床复核。</p>
          <ul class="footer__sources">${srcLinks}</ul>
          <a class="footer__more" href="${attr(VS.url('/about#sources'))}" data-link data-path="/about">查看全部来源 ${ic('arrowRight', 13)}</a>
        </div>
      </div>
      <div class="footer__bottom">
        <div class="container footer__bottom-inner">
          <p><strong>安全声明：</strong>本站内容仅供健康科普，不能替代专业诊疗；自测结果不等于确诊。出现紧急情况请立即拨打 120 或前往急诊。</p>
          <div class="footer__meta"><span>© 2026 维他星 · 静态原型 v${esc(D.META.version)}</span><a href="${attr(VS.url('/admin'))}" data-link data-path="/admin">管理后台（演示）</a></div>
        </div>
      </div>
    </footer>`;
  }

  function buildDock(path) {
    const active = activeMain(path);
    const items = [
      { key: 'home', path: '/', label: '首页', icon: 'home' },
      { key: 'vitamins', path: '/vitamins', label: '图鉴', icon: 'book' },
      { key: 'assessment', path: '/assessment', label: '自测', icon: 'clipboard', center: true },
      { key: 'diet', path: '/diet', label: '饮食', icon: 'apple' },
      { key: 'history', path: '/history', label: '我的', icon: 'heart' },
    ];
    return `<nav class="mobile-dock" aria-label="快捷导航">
      ${items.map((n) => `<a class="dock-item ${n.center ? 'dock-item--center' : ''} ${active === n.key ? 'is-active' : ''}" href="${attr(VS.url(n.path))}" data-link data-path="${attr(n.path)}" ${active === n.key ? 'aria-current="page"' : ''}>
        <span class="dock-icon">${ic(n.icon, n.center ? 24 : 21)}</span><span class="dock-label">${n.label}</span>
      </a>`).join('')}
    </nav>`;
  }

  // ---------- 路由与渲染 ----------
  function resolveRoute(path, parts) {
    const P = VS.pages;
    if (path === '/') return P.home;
    if (path === '/vitamins') return P.vitamins;
    if (parts[0] === 'vitamins' && parts.length === 2) return (ctx) => P.vitaminDetail({ ...ctx, id: decodeURIComponent(parts[1]) });
    if (path === '/assessment') return P.assessment;
    if (path === '/result') return P.result;
    if (path === '/diet') return P.diet;
    if (path === '/checks') return P.checks;
    if (path === '/history') return P.history;
    if (path === '/articles') return P.articles;
    if (parts[0] === 'articles' && parts.length === 2) return (ctx) => P.articleDetail({ ...ctx, id: decodeURIComponent(parts[1]) });
    if (path === '/about') return P.about;
    if (path === '/disclaimer') return P.disclaimer;
    if (path === '/privacy') return P.privacy;
    if (path === '/feedback') return P.feedback;
    if (path === '/admin') return P.admin;
    return P.notFound;
  }

  function renderCurrent(opts = {}) {
    const loc = parseLocation();
    if (!opts.sameRoute) ui.routeToken = (ui.routeToken || 0) + 1;
    const routeFn = resolveRoute(loc.path, partsOf(loc.path));
    if (!routeFn) { console.warn('Route has no page yet:', loc.path); return; }
    const ctx = { path: loc.path, parts: loc.parts, query: loc.query, loc, token: ui.routeToken };
    let page;
    try { page = routeFn(ctx) || { title: '维他星', html: '' }; }
    catch (err) {
      console.error('Page render error:', err);
      page = { title: '页面开了个小差', html: `<div class="page"><div class="container"><div class="empty-state"><div class="empty-state__art">🛠️</div><h1>页面开了个小差</h1><p>请刷新页面重试。如果问题一直存在，可以在“意见反馈”里告诉我们。</p><button type="button" class="btn btn--primary" data-action="reload">重新加载</button></div></div></div>` };
    }
    const header = buildHeader(loc.path);
    const footer = buildFooter();
    const dock = buildDock(loc.path);
    const app = document.getElementById('app');
    app.innerHTML = `<div class="app-shell">${header}<main id="main" tabindex="-1">${page.html || ''}</main>${footer}${dock}</div>`;
    document.title = `${page.title || '维他星'} · 维他星`;
    document.body.dataset.page = loc.parts[0] || 'home';
    if (!opts.keepMenu) closeMenu();
    if (opts.scroll !== false && !opts.sameRoute) window.scrollTo(0, 0);
    if (opts.sameRoute && opts.scroll === true) window.scrollTo(0, 0);
    if (loc.hash && !opts.sameRoute) {
      const anchorId = loc.hash.slice(1);
      requestAnimationFrame(() => {
        const target = document.getElementById(anchorId);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    const warn = store.getWarnings();
    if (warn.loadWarning) { toast(warn.loadWarning, 'warn'); store.clearWarnings(); }
    else if (warn.saveWarning) { toast(warn.saveWarning, 'warn'); store.clearWarnings(); }
    // 锚点滚动（如 /about#sources）只支持简单 hash：查询串后不处理，由页面按钮滚动。
  }
  function partsOf(path) { return path.split('/').filter(Boolean); }
  VS.renderCurrent = renderCurrent;
  VS.renderPage = renderCurrent;

  // ---------- 全局事件 ----------
  function handleClick(e) {
    const link = e.target.closest('a[data-link]');
    if (link && !e.defaultPrevented) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) return;
      e.preventDefault();
      const path = link.dataset.path || (HASH_MODE ? link.getAttribute('href').replace(/^#/, '') : link.getAttribute('href'));
      go(path);
      return;
    }
    const backdrop = e.target.closest('[data-modal-backdrop]');
    if (backdrop && e.target === backdrop) { closeModal(); return; }
    const close = e.target.closest('[data-modal-close]');
    if (close) { e.preventDefault(); closeModal(); return; }
    const scroller = e.target.closest('[data-scroll]');
    if (scroller) {
      e.preventDefault();
      const el = document.getElementById(scroller.dataset.scroll);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const actionEl = e.target.closest('[data-action]');
    if (actionEl && !actionEl.disabled) {
      const name = actionEl.dataset.action;
      const fn = VS.actions[name];
      if (fn) {
        if (actionEl.tagName !== 'A') e.preventDefault();
        try { fn(actionEl, e); } catch (err) { console.error('Action failed:', name, err); toast('操作没有完成，请稍后再试。', 'warn'); }
      }
    }
  }

  function handleInput(e) {
    const t = e.target;
    if (!t || !t.matches) return;
    if (t.id === 'vitamin-search' && VS.filterVitaminCards) { VS.filterVitaminCards(); return; }
    if (t.id === 'food-search' && VS.refreshFoodGrid) { VS.refreshFoodGrid(); return; }
    if (t.matches('[data-bind]')) {
      const type = (t.type || '').toLowerCase();
      if (['checkbox', 'radio', 'select-one', 'select-multiple', 'file'].includes(type) || t.tagName === 'SELECT') return;
      setPath(ui, t.dataset.bind, t.value);
    }
  }

  function handleChange(e) {
    const t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('[data-shopping]')) {
      ui.shoppingChecks[t.dataset.shopping] = t.checked;
      writeLocalJson('vitaminStar.shopping.v1', ui.shoppingChecks);
      const wrap = t.closest('.shop-item');
      if (wrap) wrap.classList.toggle('is-checked', t.checked);
      if (VS.updateShoppingProgress) VS.updateShoppingProgress();
      return;
    }
    if (t.matches('[data-question-check]')) {
      ui.checkedQuestions[t.dataset.questionCheck] = t.checked;
      writeLocalJson('vitaminStar.questions.v1', ui.checkedQuestions);
      const wrap = t.closest('.question-item');
      if (wrap) wrap.classList.toggle('is-checked', t.checked);
      return;
    }
    if (t.matches('[data-group]')) {
      const path = t.dataset.group;
      const arr = getPath(ui, path) || [];
      const val = t.value;
      if (t.checked) { if (!arr.includes(val)) arr.push(val); }
      else { const i = arr.indexOf(val); if (i >= 0) arr.splice(i, 1); }
      setPath(ui, path, arr);
      refreshCurrent();
      return;
    }
    if (t.matches('[data-bind]')) {
      const type = (t.type || '').toLowerCase();
      if (type === 'checkbox') setPath(ui, t.dataset.bind, t.checked);
      else setPath(ui, t.dataset.bind, t.value);
      const path = t.dataset.bind;
      if (path.startsWith('diary.') && path === 'diary.date') {
        if (VS.loadDiaryDate) VS.loadDiaryDate(t.value);
        refreshCurrent();
        return;
      }
      if (path.startsWith('diet.') && (path === 'diet.profile.age' || path === 'diet.profile.sex')) {
        if (store.hasConsent()) store.setProfile(Number(ui.diet.profile.age) || 0, ui.diet.profile.sex);
        refreshCurrent();
        return;
      }
      if (path.startsWith('admin.') || path.startsWith('assessment.') || path.startsWith('diary.') || path.startsWith('feedback.') || path.startsWith('diet.')) {
        refreshCurrent();
        return;
      }
      if (t.dataset.rerender !== 'false') refreshCurrent();
      return;
    }
  }

  function handleSubmit(e) {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const handler = VS.forms[form.dataset.form];
    if (handler) {
      try { handler(form, e); } catch (err) { console.error('Form failed:', form.dataset.form, err); toast('提交没有完成，请检查填写内容后重试。', 'warn'); }
    }
  }

  function handleKeydown(e) {
    if (e.key === 'Escape') {
      if (ui.modal) { closeModal(); return; }
      if (ui.menuOpen) closeMenu();
      return;
    }
    if (e.key === 'Tab' && ui.modal) {
      const dialog = modalRoot().querySelector('.modal');
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!focusable.length) { e.preventDefault(); dialog.focus(); return; }
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  function getPath(obj, path) {
    return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  }
  function setPath(obj, path, value) {
    const ks = path.split('.');
    let o = obj;
    for (let i = 0; i < ks.length - 1; i++) { if (!o[ks[i]] || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = value;
  }
  VS.getPath = getPath; VS.setPath = setPath;

  // 核心通用 action
  VS.actions['toggle-menu'] = () => {
    ui.menuOpen = !ui.menuOpen;
    const menu = document.getElementById('mobile-menu'), back = document.getElementById('menu-backdrop'), btn = document.getElementById('menu-toggle');
    if (menu) { menu.classList.toggle('is-open', ui.menuOpen); menu.setAttribute('aria-hidden', String(!ui.menuOpen)); }
    if (back) back.classList.toggle('is-open', ui.menuOpen);
    if (btn) btn.setAttribute('aria-expanded', String(ui.menuOpen));
    document.body.classList.toggle('menu-open', ui.menuOpen);
  };
  VS.actions['close-menu'] = () => closeMenu();
  VS.actions['reload'] = () => location.reload();
  VS.actions['print'] = () => {
    if (window.VitaNative && window.VitaNative.isNative && window.VitaNative.isNative()) {
      window.VitaNative.printCurrentPage(document.title);
    } else {
      window.print();
    }
  };
  VS.actions['open-emergency'] = () => {
    const list = D.RED_FLAGS.map((f) => `<li><span class="red-dot"></span><div><strong>${esc(f.label)}</strong><small>${esc(f.hint)}</small></div></li>`).join('');
    openModal({
      title: '这些情况，请立即就医', eyebrow: '紧急信号 · 不要等待', iconName: 'alertTriangle', iconTone: 'tone-danger', size: 'md',
      body: `<div class="emergency-modal">
        <p class="lead-small">如果自己或身边的人出现以下任何一种情况，<strong>不要先做自测、不要先吃维生素、不要等明天</strong>：</p>
        <ul class="red-flag-list">${list}</ul>
        <div class="callout callout--danger"><strong>请立即拨打 120 或前往最近急诊。</strong>不要独自驾车；让身边的人陪同，并带上正在使用的药物/保健品清单或包装。</div>
      </div>`,
      footer: `<button type="button" class="btn btn--ghost" data-modal-close>我已知晓</button>
        ${VS.link('/checks', '查看检查与就医指引', 'btn btn--soft')}
        <a class="btn btn--danger" href="tel:120">${ic('phone', 17)} 拨打 120</a>`,
    });
  };
  VS.actions['open-due-reminders'] = () => {
    ui.historyTab = 'reminders';
    go('/history');
  };

  function boot() {
    const portal = document.getElementById('portal');
    portal.innerHTML = `<div id="modal-root"></div><div id="toast-root" aria-live="polite" aria-atomic="true"></div>`;
    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('change', handleChange);
    document.addEventListener('submit', handleSubmit);
    document.addEventListener('keydown', handleKeydown);
    window.addEventListener('popstate', () => { if (HISTORY_MODE) renderCurrent({ scroll: false }); });
    window.addEventListener('hashchange', () => { if (HASH_MODE) renderCurrent({ scroll: false }); });
    window.addEventListener('storage', (e) => {
      if (e.key === store.KEY) { store.load(); ui.diet.profile = { ...S().profile }; renderCurrent({ scroll: false, sameRoute: true }); }
    });
    window.addEventListener('vita:open-reminders', () => {
      if (ui.modal) closeModal(true);
      ui.historyTab = 'reminders';
      go('/history');
    });
    renderCurrent({ scroll: false });
    if (window.VitaNative && window.VitaNative.isNative && window.VitaNative.isNative()) {
      try {
        window.VitaNative.ready();
        window.VitaNative.syncReminders(S().reminders);
      } catch (err) { console.warn('native ready:', err); }
    }
  }
  VS.boot = boot;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
