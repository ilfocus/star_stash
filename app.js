(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const BATCH = 60;

  const StarStash = window.StarStash || {};
  const i18n = StarStash.i18n;
  const hasI18n = !!(i18n && typeof i18n.t === 'function' && typeof i18n.getLang === 'function');

  let langStorage = null;
  try { langStorage = window.localStorage; } catch { langStorage = null; }

  let lang = hasI18n ? i18n.getLang(langStorage) : 'en';
  const tr = (key, vars) => (hasI18n ? i18n.t(lang, key, vars) : key);
  const locale = () => (lang === 'zh' ? 'zh-CN' : 'en');
  let nf = new Intl.NumberFormat(locale());
  let rtf = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });

  function refreshFormatters() {
    const loc = locale();
    nf = new Intl.NumberFormat(loc);
    rtf = new Intl.RelativeTimeFormat(loc, { numeric: 'auto' });
  }

  const SORTS = [
    { key: 'recent', labelKey: 'sortRecent' },
    { key: 'stars', labelKey: 'sortStars' },
    { key: 'updated', labelKey: 'sortUpdated' },
    { key: 'oldest', labelKey: 'sortOldest' },
  ];

  const TIME_KEYS = { all: 'timeAll', 7: 'time7', 30: 'time30', 365: 'time365' };

  const LANG_COLORS = {
    Swift: '#f05138', Python: '#3572a5', 'Objective-C': '#438eff', TypeScript: '#3178c6',
    JavaScript: '#d5b928', Rust: '#dea584', Dart: '#00b4ab', C: '#6b6b6b', 'C++': '#f34b7d',
    Go: '#00add8', Java: '#b07219', HTML: '#e34c26', CSS: '#563d7c', Shell: '#89e051',
    Vue: '#41b883', Ruby: '#701516', Kotlin: '#a97bff', 'C#': '#178600', PHP: '#4f5d95',
    'Jupyter Notebook': '#da5b0b', Lua: '#000080', TeX: '#3d6117', Zig: '#ec915c',
    Haskell: '#5e5086', Elixir: '#6e4a7e', Scala: '#c22d40', 'F#': '#b845fc',
    Assembly: '#6e4c13', PowerShell: '#012456', 'Objective-C++': '#6866fb', R: '#198ce7',
  };

  const ICONS = {
    all: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
    language: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    spark: '<path d="M11 3l1.7 4.8L17.5 9.5l-4.8 1.7L11 16l-1.7-4.8L4.5 9.5l4.8-1.7z"/><path d="M18 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2.2"/><path d="M7 9l3 3-3 3M12.5 15H17"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="2.2"/><path d="M9 4v16M9 10.5h12"/>',
    server: '<rect x="3" y="3.5" width="18" height="7" rx="2"/><rect x="3" y="13.5" width="18" height="7" rx="2"/><path d="M7 7h.01M7 17h.01"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    rocket: '<path d="M12 3c3 1.5 5 4.2 5 8l-2.5 2.5h-5L7 11c0-3.8 2-6.5 5-8z"/><circle cx="12" cy="9" r="1.6"/><path d="M9.5 13.5L7 20l4-1.5M14.5 13.5L17 20l-4-1.5"/>',
    book: '<path d="M4 4.5A2.5 2.5 0 016.5 2H20v17H6.5A2.5 2.5 0 004 21.5z"/><path d="M4 4.5v17M8 7h8M8 11h6"/>',
    coffee: '<path d="M4 8h13v5a5 5 0 01-5 5H9a5 5 0 01-5-5z"/><path d="M17 9h2.5a2.5 2.5 0 010 5H17M6 3v2M10 3v2M14 3v2"/>',
    shield: '<path d="M12 3l8 3v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/>',
    apple: '<path d="M12 8c-2.5-2-6 .1-6 3.5 0 3.9 2.7 7.5 4.8 7.5.7 0 1.2-.3 1.2-.3s.5.3 1.2.3c2.1 0 4.8-3.6 4.8-7.5 0-3.4-3.5-5.5-6-3.5z"/><path d="M12 8c0-2.2 1.2-3.6 3-4"/>',
    other: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  };

  const SVG = {
    star: '<svg viewBox="0 0 24 24"><path d="M12 3.2l2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.6-5 2.6 1-5.6-4.1-4 5.6-.8z"/></svg>',
    github: '<svg viewBox="0 0 24 24"><path d="M9 19c-4 1.2-4-2.2-6-2.8m12 5.3v-3.9c0-1.1.1-1.6-.5-2.2 2.8-.3 5.5-1.4 5.5-6a4.7 4.7 0 00-1.3-3.2 4.3 4.3 0 00-.1-3.3s-1.2-.4-3.7 1.3a12.8 12.8 0 00-6.8 0C5.6 2.5 4.4 2.9 4.4 2.9a4.3 4.3 0 00-.1 3.3A4.7 4.7 0 003 9.4c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2.2v3.9"/></svg>',
    external: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9"/><path d="M19 13v5a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2h5"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/></svg>',
  };

  // ---------- helpers ----------

  const escapeHTML = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[ch]);

  const escapeAttr = escapeHTML;

  function safeUrl(value) {
    if (!value) return '';
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
    } catch {
      return '';
    }
  }

  function repoUrl(repo) {
    return `https://github.com/${String(repo.full_name || '').split('/').map(encodeURIComponent).join('/')}`;
  }

  function withAvatarSize(url) {
    if (!url) return '';
    return `${url}${url.includes('?') ? '&' : '?'}s=96`;
  }

  function compact(n) {
    if (lang === 'zh') {
      if (n >= 1e8) return `${(n / 1e8).toFixed(1).replace(/\.0$/, '')} 亿`;
      if (n >= 1e4) return `${(n / 1e4).toFixed(1).replace(/\.0$/, '')} 万`;
      return nf.format(n);
    }
    if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, '')}B`;
    if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
    return nf.format(n);
  }

  function toTime(value) {
    if (value == null || value === '') return NaN;
    if (typeof value === 'number') return value;
    const num = Number(value);
    if (Number.isFinite(num)) return num;
    return Date.parse(value);
  }

  function fullDate(value) {
    const ms = toTime(value);
    if (!Number.isFinite(ms)) return '—';
    const date = new Date(ms);
    if (lang === 'zh') {
      return date
        .toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
        .replace(/\//g, '-');
    }
    return date.toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function formatReset(resetAt) {
    const ms = toTime(resetAt);
    if (!Number.isFinite(ms)) return '';
    const date = new Date(ms);
    const now = new Date();
    const loc = locale();
    const time = date.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
    if (date.toDateString() === now.toDateString()) return time;
    if (lang === 'zh') return `${date.getMonth() + 1}月${date.getDate()}日 ${time}`;
    const day = date.toLocaleDateString('en', { month: 'short', day: 'numeric' });
    return `${day}, ${time}`;
  }

  function resetPhrase(resetAt) {
    const ms = toTime(resetAt);
    if (!Number.isFinite(ms)) return '';
    if (ms <= Date.now()) return tr('resetPhraseRecovered');
    const when = formatReset(ms);
    return when ? tr('resetPhraseAt', { when }) : '';
  }

  function relTime(iso) {
    if (!iso) return '';
    const diff = new Date(iso).getTime() - Date.now();
    if (!Number.isFinite(diff)) return '';
    const abs = Math.abs(diff);
    const units = [
      ['year', 31536000000], ['month', 2592000000], ['week', 604800000],
      ['day', 86400000], ['hour', 3600000], ['minute', 60000],
    ];
    for (const [unit, ms] of units) {
      if (abs >= ms) return rtf.format(Math.round(diff / ms), unit);
    }
    return tr('justNow');
  }

  function langColor(name) {
    return LANG_COLORS[name] || 'var(--faint)';
  }

  function icon(key) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[key] || ICONS.other}</svg>`;
  }

  function avatarMarkup(repo, size, extraClass = '') {
    const url = safeUrl(withAvatarSize(repo.avatar));
    const fallback = escapeHTML(String(repo.name || '').slice(0, 1));
    return `<span class="${extraClass || 'avatar-wrap'}">
      <span class="avatar-fallback">${fallback}</span>
      ${url ? `<img src="${escapeAttr(url)}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
    </span>`;
  }

  // ---------- modules ----------

  const classify = StarStash.classify;
  const github = StarStash.github;
  const cacheMod = StarStash.cache;
  const modulesReady = !!(
    hasI18n &&
    classify && typeof classify.buildData === 'function' &&
    github && typeof github.fetchStars === 'function' && typeof github.parseUsername === 'function' &&
    cacheMod && typeof cacheMod.create === 'function'
  );

  let cache = null;
  if (modulesReady) {
    try {
      let storage = null;
      try { storage = window.localStorage; } catch {}
      cache = cacheMod.create(storage, { maxUsers: 5 });
    } catch {
      cache = null;
    }
  }

  function cacheGet(username) {
    if (!cache) return null;
    try { return cache.get(username); } catch { return null; }
  }

  function cacheSet(username, entry) {
    if (!cache) return false;
    try { return cache.set(username, entry); } catch { return false; }
  }

  function cacheList() {
    if (!cache) return [];
    try {
      const items = cache.list();
      return Array.isArray(items) ? items : [];
    } catch {
      return [];
    }
  }

  // Re-run the classifier on cached data when the category rules change, so
  // users keep their fetched stars without spending GitHub API quota.
  function reclassifyCachedData(data) {
    if (!data || !Array.isArray(data.repos)) return data;
    const meta = data.meta || {};
    if (meta.classifierVersion === classify.CLASSIFIER_VERSION) return data;

    const items = data.repos.map((r) => ({
      starred_at: r.starred_at,
      repo: {
        id: r.id,
        name: r.name,
        full_name: r.full_name,
        owner: { login: r.owner, avatar_url: r.avatar },
        description: r.description,
        homepage: r.homepage,
        language: r.language,
        topics: r.topics,
        stargazers_count: r.stars,
        forks_count: r.forks,
        open_issues_count: r.issues,
        archived: r.archived,
        license: r.license ? { spdx_id: r.license } : null,
        created_at: r.created_at,
        updated_at: r.updated_at,
        pushed_at: r.pushed_at,
      },
    }));
    const generated = Date.parse(meta.generatedAt);
    return classify.buildData(items, Number.isFinite(generated) ? { now: generated } : {});
  }

  function parseUsernameSafe(raw) {
    if (raw == null) return null;
    const value = String(raw).trim();
    if (!value) return null;
    if (github && typeof github.parseUsername === 'function') {
      try { return github.parseUsername(value); } catch { return null; }
    }
    return /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(value) ? value : null;
  }

  // ---------- state ----------

  const state = {
    group: 'all',
    lang: 'all',
    q: '',
    sort: 'recent',
    time: 'all',
    shown: BATCH,
    rendered: 0,
  };

  let meta = {};
  let repos = [];
  let groupMap = new Map();
  let filtered = [];
  let currentRepo = null;
  let lastFocus = null;

  let currentView = 'home';
  let current = { username: '', key: '', data: null, savedAt: null, complete: true, resetAt: null };
  let errorState = { code: '', username: '', resetAt: null, key: '' };
  let pendingRepo = '';
  let requestToken = 0;
  let activeAbort = null;
  let loadingKey = '';
  let loadingUsername = '';
  let lastLoadingProgress = null;
  let refreshUsername = '';
  let lastRefreshProgress = null;

  // ---------- static UI ----------

  const searchWrap = $('#searchWrap');
  const search = $('#search');
  const clearSearch = $('#clearSearch');
  const groupNav = $('#groupNav');
  const langNav = $('#langNav');
  const sortTabs = $('#sortTabs');
  const timeFilter = $('#timeFilter');
  const list = $('#list');
  const listPanel = $('#listPanel');
  const listFoot = $('#listFoot');
  const loadMore = $('#loadMore');
  const loadHint = $('#loadHint');
  const resultCount = $('#resultCount');
  const resetFilters = $('#resetFilters');
  const empty = $('#empty');
  const drawer = $('#drawer');
  const drawerBody = $('#drawerBody');
  const drawerClose = $('#drawerClose');
  const scrim = $('#scrim');
  const toastEl = $('#toast');
  const themeToggle = $('#themeToggle');
  const langToggle = $('#langToggle');
  const topUserLink = $('#topUserLink');
  const refreshBar = $('#refreshBar');
  const refreshText = $('#refreshText');
  const partialNotice = $('#partialNotice');
  const partialText = $('#partialText');
  const userForm = $('#userForm');
  const usernameInput = $('#usernameInput');
  const userFormError = $('#userFormError');

  const VIEWS = {
    home: $('#homeView'),
    loading: $('#loadingView'),
    error: $('#errorView'),
    empty: $('#emptyView'),
    loaded: $('#userView'),
  };

  function setView(name) {
    currentView = name;
    Object.keys(VIEWS).forEach((key) => {
      VIEWS[key].hidden = key !== name;
    });
    document.body.dataset.view = name;
    searchWrap.hidden = name !== 'loaded';
    if (name !== 'loaded') topUserLink.hidden = true;
  }

  function safeReplaceHash(hash) {
    const base = location.pathname + location.search;
    const target = hash || base;
    try {
      history.replaceState(null, '', target);
      return;
    } catch {}
    if (hash) {
      try { location.hash = hash; } catch {}
    }
  }

  function navigateHome({ replace = false } = {}) {
    if (!location.hash) {
      handleRoute();
      return;
    }
    const base = location.pathname + location.search;
    if (replace) {
      try {
        history.replaceState(null, '', base);
        handleRoute();
        return;
      } catch {}
      try {
        history.replaceState(null, '', `${base}#/`);
        handleRoute();
        return;
      } catch {}
      location.hash = '/';
      return;
    }
    try {
      history.pushState(null, '', base);
      handleRoute();
    } catch {
      location.hash = '/';
    }
  }

  function goToUser(username) {
    const target = `#u=${encodeURIComponent(username)}`;
    const key = username.toLowerCase();
    if (location.hash === target) {
      if (currentView === 'loaded' && current.key === key) return;
      if (currentView === 'loading' && loadingKey === key) return;
      if (currentView === 'empty' && current.key === key) return;
      if (currentView === 'error' && errorState.key === key) {
        loadUser(username, { force: true });
        return;
      }
      handleRoute();
      return;
    }
    location.hash = target;
  }

  // ---------- route ----------

  function parseRoute() {
    const raw = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash;
    if (!raw) return { username: '', repo: '' };
    try {
      const params = new URLSearchParams(raw);
      return {
        username: (params.get('u') || '').trim(),
        repo: (params.get('repo') || '').trim(),
      };
    } catch {
      return { username: '', repo: '' };
    }
  }

  function handleRoute() {
    const route = parseRoute();

    if (!route.username) {
      cancelActiveRequest();
      requestToken++;
      closeDrawer({ updateHash: false, restoreFocus: false });
      clearCurrent();
      pendingRepo = '';
      renderHome();
      return;
    }

    const parsed = parseUsernameSafe(route.username);
    if (!parsed) {
      cancelActiveRequest();
      requestToken++;
      closeDrawer({ updateHash: false, restoreFocus: false });
      clearCurrent();
      pendingRepo = '';
      showErrorView({
        code: 'invalid-username',
        username: String(route.username).slice(0, 80),
        resetAt: null,
      });
      return;
    }

    const key = parsed.toLowerCase();
    pendingRepo = route.repo || '';

    if (currentView === 'loaded' && current.key === key) {
      syncDrawerWithRoute(route.repo);
      return;
    }
    if (currentView === 'loading' && loadingKey === key) {
      return;
    }
    if (currentView === 'empty' && current.key === key) {
      return;
    }
    if (currentView === 'error' && errorState.key === key) {
      return;
    }

    loadUser(parsed, { force: false });
  }

  function syncDrawerWithRoute(repoName) {
    if (!repoName) {
      if (drawer.classList.contains('open')) {
        closeDrawer({ updateHash: false, restoreFocus: false });
      }
      return;
    }
    const repo = findRepoByFullName(repoName);
    if (!repo) return;
    if (drawer.classList.contains('open') && currentRepo && currentRepo.id === repo.id) return;
    openRepo(repo);
  }

  function findRepoByFullName(fullName) {
    if (!fullName) return null;
    const target = fullName.toLowerCase();
    return repos.find((r) => String(r.full_name || '').toLowerCase() === target) || null;
  }

  function applyRepoFromRoute() {
    const name = pendingRepo;
    pendingRepo = '';
    if (!name) return;
    const repo = findRepoByFullName(name);
    if (repo) {
      openRepo(repo);
    } else if (current.username) {
      safeReplaceHash(`#u=${encodeURIComponent(current.username)}`);
    }
  }

  // ---------- i18n / static UI ----------

  function applyStaticI18n() {
    if (!hasI18n) return;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key) el.textContent = tr(key);
    });
    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      const spec = el.dataset.i18nAttr || '';
      spec.split(',').forEach((pair) => {
        const idx = pair.indexOf(':');
        if (idx < 0) return;
        const attr = pair.slice(0, idx).trim();
        const key = pair.slice(idx + 1).trim();
        if (attr && key) el.setAttribute(attr, tr(key));
      });
    });
  }

  function updateLangToggle() {
    if (!langToggle) return;
    const next = lang === 'zh' ? 'en' : 'zh';
    langToggle.textContent = next === 'zh' ? '中文' : 'EN';
    const label = tr(next === 'zh' ? 'langSwitchToZh' : 'langSwitchToEn');
    langToggle.setAttribute('aria-label', label);
    langToggle.title = label;
  }

  function rerenderCurrentView() {
    if (!modulesReady) return;
    if (currentView === 'home') {
      const errKey = userFormError.dataset.key || '';
      if (!userFormError.hidden && errKey) userFormError.textContent = tr(errKey);
      document.title = tr('title');
      $('#footDate').textContent = '—';
      renderRecent();
      return;
    }
    if (currentView === 'loading') {
      const username = loadingUsername || current.username;
      $('#loadingTitle').textContent = tr('loadingTitleUser', { username });
      if (lastLoadingProgress) updateLoadingProgress(lastLoadingProgress);
      else $('#loadingText').textContent = tr('loadingInitial');
      document.title = tr('docTitleLoading', { username });
      return;
    }
    if (currentView === 'error') {
      showErrorView(errorState);
      return;
    }
    if (currentView === 'empty') {
      renderEmpty(current.username);
      return;
    }
    if (currentView === 'loaded') {
      const wasRefreshing = !refreshBar.hidden;
      const refreshingUser = refreshUsername;
      const refreshingProgress = lastRefreshProgress;
      renderLoaded({ preserveFilters: true, preserveShown: true });
      if (wasRefreshing) {
        showRefreshBar(refreshingUser || current.username);
        if (refreshingProgress) updateRefreshProgress(refreshingProgress);
      }
      if (drawer.classList.contains('open') && currentRepo) {
        const scroll = drawer.scrollTop;
        renderDrawer(currentRepo);
        drawer.scrollTop = scroll;
      }
    }
  }

  function setLanguage(next) {
    const target = next === 'zh' ? 'zh' : 'en';
    if (target === lang) return;
    lang = target;
    if (hasI18n) i18n.setLang(langStorage, lang);
    refreshFormatters();
    applyStaticI18n();
    updateLangToggle();
    applyTheme(document.documentElement.dataset.theme, false);
    rerenderCurrentView();
  }

  // ---------- theme ----------

  function applyTheme(theme, persist) {
    document.documentElement.dataset.theme = theme;
    themeToggle.innerHTML = theme === 'dark' ? SVG.sun : SVG.moon;
    const label = theme === 'dark' ? tr('themeToLight') : tr('themeToDark');
    themeToggle.setAttribute('aria-label', label);
    themeToggle.title = label;
    if (persist) {
      try { localStorage.setItem('starstash-theme', theme); } catch {}
    }
  }

  applyStaticI18n();
  updateLangToggle();

  const storedTheme = (() => {
    try { return localStorage.getItem('starstash-theme'); } catch { return null; }
  })();
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(storedTheme || systemTheme, false);

  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
  });

  if (langToggle) {
    langToggle.addEventListener('click', () => {
      setLanguage(lang === 'zh' ? 'en' : 'zh');
    });
  }

  if (!modulesReady) {
    setView('error');
    $('#errorTitle').textContent = hasI18n ? tr('modulesTitle') : "The page didn't load completely";
    $('#errorText').textContent = hasI18n ? tr('modulesText') : 'Make sure lib/classify.js, lib/i18n.js, lib/github.js, lib/cache.js, and app.js all loaded.';
    $('#retryBtn').hidden = true;
    $('#errorHomeBtn').hidden = true;
    return;
  }

  // ---------- toast / copy ----------

  let toastTimer = null;

  function toast(message) {
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      setTimeout(() => { toastEl.hidden = true; }, 200);
    }, 2000);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      ta.remove();
      return ok;
    }
  }

  // ---------- view rendering ----------

  function clearCurrent() {
    current = { username: '', key: '', data: null, savedAt: null, complete: true, resetAt: null };
    meta = {};
    repos = [];
    groupMap = new Map();
    filtered = [];
    loadingKey = '';
  }

  function renderHome() {
    setView('home');
    hideRefreshBar();
    usernameInput.value = '';
    userFormError.hidden = true;
    userFormError.textContent = '';
    document.title = tr('title');
    $('#footDate').textContent = '—';
    renderRecent();
  }

  function renderRecent() {
    const section = $('#recentSection');
    const listEl = $('#recentList');
    const items = cacheList().slice(0, 6);
    if (!items.length) {
      section.hidden = true;
      listEl.innerHTML = '';
      return;
    }
    section.hidden = false;
    listEl.innerHTML = items
      .map((item) => {
        const name = String(item && item.username ? item.username : '');
        if (!name) return '';
        const count = Number(item.count);
        const countText = Number.isFinite(count) ? nf.format(count) : '—';
        const savedText = fullDate(item.savedAt);
        const metaText = tr('recentItemMeta', {
          count: countText,
          date: savedText !== '—' ? ` · ${savedText}` : '',
        });
        return `<a class="recent-item" href="#u=${escapeAttr(encodeURIComponent(name))}">
          <span class="recent-mark" aria-hidden="true">${escapeHTML(name.slice(0, 1).toUpperCase())}</span>
          <span class="recent-main">
            <span class="recent-name">${escapeHTML(name)}</span>
            <span class="recent-meta">${escapeHTML(metaText)}</span>
          </span>
          <span class="recent-arrow" aria-hidden="true">→</span>
        </a>`;
      })
      .join('');
  }

  function renderEmpty(username) {
    pendingRepo = '';
    hideRefreshBar();
    setView('empty');
    $('#emptyTitle').textContent = tr('emptyTitleUser', { username });
    $('#emptyText').textContent = tr('emptyTextUser', { username });
    document.title = tr('docTitleEmpty', { username });
  }

  function showErrorView(info) {
    hideRefreshBar();
    const code = info.code || 'network';
    const copy = describeError(info);
    errorState = {
      code,
      username: info.username || '',
      resetAt: info.resetAt || null,
      key: String(info.username || '').toLowerCase(),
    };
    setView('error');
    $('#errorTitle').textContent = copy.title;
    $('#errorText').textContent = copy.text;
    $('#retryBtn').hidden = code === 'invalid-username' || !info.username;
    $('#errorHomeBtn').hidden = false;
    document.title = tr('docTitleError');
  }

  function describeError(info) {
    const username = info.username || '';
    switch (info.code) {
      case 'invalid-username':
        return {
          title: tr('errInvalidTitle'),
          text: tr('errInvalidText'),
        };
      case 'not-found':
        return {
          title: tr('errNotFoundTitle', { username }),
          text: tr('errNotFoundText'),
        };
      case 'rate-limited': {
        const resetMs = toTime(info.resetAt);
        let text = tr('errRateText');
        if (Number.isFinite(resetMs)) {
          text = resetMs > Date.now()
            ? tr('errRateTextAt', { when: formatReset(resetMs) })
            : tr('errRateTextReset');
        }
        return { title: tr('errRateTitle'), text };
      }
      case 'network':
        return {
          title: tr('errNetworkTitle'),
          text: tr('errNetworkText'),
        };
      case 'server':
        return {
          title: tr('errServerTitle'),
          text: tr('errServerText'),
        };
      default:
        return {
          title: tr('errDefaultTitle'),
          text: tr('errDefaultText'),
        };
    }
  }

  function summarizeError(info) {
    switch (info.code) {
      case 'not-found':
        return tr('errSummaryNotFound');
      case 'rate-limited': {
        const phrase = resetPhrase(info.resetAt);
        return phrase ? tr('errSummaryRateWith', { phrase }) : tr('errSummaryRate');
      }
      case 'network':
        return tr('errSummaryNetwork');
      case 'server':
        return tr('errSummaryServer');
      case 'invalid-username':
        return tr('errSummaryInvalid');
      default:
        return tr('errSummaryDefault');
    }
  }

  function showLoadingView(username) {
    loadingKey = username.toLowerCase();
    loadingUsername = username;
    lastLoadingProgress = null;
    hideRefreshBar();
    setView('loading');
    $('#loadingTitle').textContent = tr('loadingTitleUser', { username });
    $('#loadingText').textContent = tr('loadingInitial');
    document.title = tr('docTitleLoading', { username });
  }

  function updateLoadingProgress(progress) {
    if (currentView !== 'loading') return;
    lastLoadingProgress = progress || null;
    const p = progress || {};
    const page = Number(p.page) || 1;
    const total = p.totalPages ? Number(p.totalPages) : null;
    const count = Number(p.count) || 0;
    const pageText = total ? tr('loadingPage', { page, total }) : tr('loadingPageSingle', { page });
    $('#loadingText').textContent = tr('loadingProgress', { page: pageText, count: nf.format(count) });
  }

  function showRefreshBar(username) {
    refreshUsername = username;
    lastRefreshProgress = null;
    refreshText.textContent = tr('refreshTextUser', { username });
    refreshBar.hidden = false;
  }

  function updateRefreshProgress(progress) {
    if (refreshBar.hidden) return;
    lastRefreshProgress = progress || null;
    const p = progress || {};
    const page = Number(p.page) || 1;
    const total = p.totalPages ? Number(p.totalPages) : null;
    const count = Number(p.count) || 0;
    const pageText = total ? tr('loadingPage', { page, total }) : tr('loadingPageSingle', { page });
    refreshText.textContent = tr('refreshProgress', { page: pageText, count: nf.format(count) });
  }

  function hideRefreshBar() {
    refreshBar.hidden = true;
    lastRefreshProgress = null;
  }

  function renderPartialNotice() {
    if (current.complete === false) {
      const resetMs = toTime(current.resetAt);
      if (Number.isFinite(resetMs)) {
        partialText.textContent = resetMs > Date.now()
          ? tr('partialResetAt', { when: formatReset(resetMs) })
          : tr('partialReset');
      } else {
        partialText.textContent = tr('partialIncomplete');
      }
      partialNotice.hidden = false;
    } else {
      partialNotice.hidden = true;
      partialText.textContent = '';
    }
  }

  function buildGroupMap() {
    groupMap = new Map();
    const groups = Array.isArray(meta.groups) ? meta.groups : [];
    for (const g of groups) groupMap.set(g.key, g);
    if (meta.otherCount) groupMap.set('other', { key: 'other', name: 'Other', icon: 'other', count: meta.otherCount });
  }

  function resetUserState() {
    state.group = 'all';
    state.lang = 'all';
    state.q = '';
    state.sort = 'recent';
    state.time = 'all';
    state.shown = BATCH;
    state.rendered = 0;
    filtered = [];
    search.value = '';
    clearSearch.hidden = true;
    timeFilter.value = 'all';
    list.innerHTML = '';
  }

  function renderHeaderStats() {
    const count = Number(meta.count ?? repos.length) || 0;
    const totalStars = Number(meta.totalStars) || 0;
    const languageCount = Number(meta.languages) || 0;
    const week = Number(meta.starredLast7d) || 0;

    $('#headUser').textContent = current.username;
    $('#headCount').textContent = nf.format(count);
    $('#statCount').textContent = nf.format(count);
    $('#statStars').textContent = compact(totalStars);
    $('#statLangs').textContent = nf.format(languageCount);
    $('#statWeek').textContent = `+${week}`;
    search.placeholder = tr('searchPlaceholderCount', { count: nf.format(count) });

    const snapshot = fullDate(meta.generatedAt || current.savedAt);
    $('#snapshotDate').textContent = snapshot;
    $('#footDate').textContent = snapshot;

    const ghUrl = `https://github.com/${encodeURIComponent(current.username)}?tab=stars`;
    topUserLink.href = ghUrl;
    topUserLink.innerHTML = `@${escapeHTML(current.username)} <span aria-hidden="true">↗</span>`;
    topUserLink.hidden = false;

    const aboutLink = $('#aboutGhLink');
    aboutLink.href = ghUrl;
    aboutLink.textContent = tr('aboutGhLinkUser', { username: current.username });
  }

  function renderGroupNav() {
    const groups = Array.isArray(meta.groups) ? meta.groups : [];
    const count = Number(meta.count ?? repos.length) || 0;
    const items = [
      { key: 'all', name: tr('groupAll'), icon: 'all', count },
      ...groups
        .filter((g) => (Number(g.count) || 0) > 0)
        .map((g) => ({ ...g, name: i18n.groupName(lang, g.key, g.name) })),
    ];
    if (meta.otherCount) {
      items.push({ key: 'other', name: i18n.groupName(lang, 'other', 'Other'), icon: 'other', count: meta.otherCount });
    }

    groupNav.innerHTML = items
      .map(
        (g) => `<button class="nav-item${state.group === g.key ? ' active' : ''}" data-group="${escapeAttr(g.key)}">
          ${icon(g.icon)}<span class="nav-name">${escapeHTML(g.name)}</span><span class="count">${nf.format(Number(g.count) || 0)}</span>
        </button>`,
      )
      .join('');
  }

  function renderLangNav() {
    const topLanguages = Array.isArray(meta.topLanguages) ? meta.topLanguages : [];
    const count = Number(meta.count ?? repos.length) || 0;
    const items = [
      { name: 'all', label: tr('langAll'), count },
      ...topLanguages.map((l) => ({ name: l.name, label: l.name, count: l.count })),
    ];
    langNav.innerHTML = items
      .map((l) =>
        l.name === 'all'
          ? `<button class="nav-item${state.lang === 'all' ? ' active' : ''}" data-lang="all">
              ${icon('language')}<span class="nav-name">${escapeHTML(l.label)}</span><span class="count">${nf.format(Number(l.count) || 0)}</span>
            </button>`
          : `<button class="nav-item${state.lang === l.name ? ' active' : ''}" data-lang="${escapeAttr(l.name)}">
              <span class="lang-dot" style="--dot:${langColor(l.name)}"></span>
              <span class="nav-name">${escapeHTML(l.label)}</span><span class="count">${nf.format(Number(l.count) || 0)}</span>
            </button>`,
      )
      .join('');
  }

  function renderSortTabs() {
    sortTabs.innerHTML = SORTS.map(
      (s) => `<button class="tab${state.sort === s.key ? ' active' : ''}" role="tab" aria-selected="${state.sort === s.key}" data-sort="${s.key}">${escapeHTML(tr(s.labelKey))}</button>`,
    ).join('');
  }

  function syncNav() {
    groupNav.querySelectorAll('[data-group]').forEach((el) => {
      el.classList.toggle('active', el.dataset.group === state.group);
    });
    langNav.querySelectorAll('[data-lang]').forEach((el) => {
      el.classList.toggle('active', el.dataset.lang === state.lang);
    });
  }

  function renderRhythm() {
    const now = new Date();
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}`,
        count: 0,
      });
    }
    const map = new Map(months.map((m) => [m.key, m]));
    for (const r of repos) {
      const d = new Date(r.starred_at);
      if (!Number.isFinite(d.getTime())) continue;
      const m = map.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (m) m.count++;
    }
    const max = Math.max(1, ...months.map((m) => m.count));
    $('#rhythmChart').innerHTML = months
      .map((m) => {
        const h = Math.max(2, Math.round((m.count / max) * 62));
        const cls = m.count === 0 ? '' : m.count === max ? 'has max' : 'has';
        const title = escapeAttr(tr('rhythmBarTitle', { month: m.label, count: nf.format(m.count) }));
        return `<span class="rhythm-bar ${cls}" style="height:${h}px" title="${title}"></span>`;
      })
      .join('');
    $('#rhythmTotal').textContent = nf.format(months.reduce((sum, m) => sum + m.count, 0));
    $('#rhythmStart').textContent = months[0].label;
    $('#rhythmEnd').textContent = months[11].label;
  }

  function renderLangBars() {
    const topLanguages = Array.isArray(meta.topLanguages) ? meta.topLanguages : [];
    const max = topLanguages[0]?.count || 1;
    $('#langBars').innerHTML = topLanguages
      .slice(0, 6)
      .map(
        (l) => `<button class="lang-row" data-lang="${escapeAttr(l.name)}" title="${escapeAttr(tr('langBarTitle', { language: l.name }))}">
          <span class="lang-dot" style="--dot:${langColor(l.name)}"></span>
          <span class="lang-name">${escapeHTML(l.name)}</span>
          <span class="lang-count">${nf.format(Number(l.count) || 0)}</span>
          <span class="lang-bar"><i style="width:${((Number(l.count) || 0) / max * 100).toFixed(1)}%"></i></span>
        </button>`,
      )
      .join('');
  }

  function renderLoaded({ preserveFilters = false, preserveShown = false } = {}) {
    const data = current.data || {};
    meta = data.meta || {};
    repos = Array.isArray(data.repos) ? data.repos : [];
    buildGroupMap();

    if (!preserveFilters) {
      resetUserState();
    } else {
      if (!preserveShown) state.shown = BATCH;
      state.rendered = 0;
      list.innerHTML = '';
      const groups = Array.isArray(meta.groups) ? meta.groups : [];
      if (state.group !== 'all' && state.group !== 'other' && !groups.some((g) => g.key === state.group)) {
        state.group = 'all';
      }
      const langs = Array.isArray(meta.topLanguages) ? meta.topLanguages : [];
      if (state.lang !== 'all' && !langs.some((l) => l.name === state.lang)) {
        state.lang = 'all';
      }
    }

    hideRefreshBar();
    setView('loaded');
    document.title = tr('docTitleUser', { username: current.username });

    renderHeaderStats();
    renderGroupNav();
    renderLangNav();
    renderSortTabs();
    renderRhythm();
    renderLangBars();
    renderPartialNotice();
    applyFilters(!preserveShown);
  }

  // ---------- loading / fetching ----------

  function cancelActiveRequest() {
    if (activeAbort) {
      const abort = activeAbort;
      activeAbort = null;
      try { abort(); } catch {}
    }
  }

  function loadUser(username, { force = false } = {}) {
    const key = username.toLowerCase();

    if (!force) {
      const cached = cacheGet(username);
      if (cached && cached.data) {
        cancelActiveRequest();
        requestToken++;
        closeDrawer({ updateHash: false, restoreFocus: false });
        const display = cached.username || username;
        let data = cached.data;
        try {
          const migrated = reclassifyCachedData(data);
          if (migrated !== data) {
            data = migrated;
            cacheSet(username, {
              data,
              savedAt: cached.savedAt,
              complete: cached.complete !== false,
              resetAt: cached.resetAt || null,
            });
          }
        } catch {
          data = cached.data;
        }
        current = {
          username: display,
          key,
          data: data,
          savedAt: cached.savedAt ?? null,
          complete: cached.complete !== false,
          resetAt: cached.resetAt || null,
        };
        const cachedRepos = Array.isArray(data.repos) ? data.repos : [];
        if (!cachedRepos.length) {
          renderEmpty(display);
        } else {
          renderLoaded();
          applyRepoFromRoute();
        }
        return;
      }
    }

    beginFetch(username, { refresh: false });
  }

  function beginFetch(username, { refresh = false } = {}) {
    const key = username.toLowerCase();
    cancelActiveRequest();
    const token = ++requestToken;
    const previous = refresh ? { ...current } : null;

    if (!refresh) {
      closeDrawer({ updateHash: false, restoreFocus: false });
      clearCurrent();
      current = { username, key, data: null, savedAt: null, complete: true, resetAt: null };
      showLoadingView(username);
    } else {
      showRefreshBar(username);
    }

    const controller = new AbortController();
    activeAbort = () => controller.abort();

    Promise.resolve()
      .then(() => github.fetchStars(username, {
        signal: controller.signal,
        onProgress: (progress) => {
          if (token !== requestToken) return;
          if (refresh) updateRefreshProgress(progress);
          else updateLoadingProgress(progress);
        },
      }))
      .then((result) => {
        if (token !== requestToken) return;
        activeAbort = null;

        let data;
        try {
          data = classify.buildData((result && result.items) || []);
        } catch {
          const err = new Error('classify failed');
          err.code = 'server';
          throw err;
        }

        const savedAt = Date.now();
        const complete = !result || result.complete !== false;
        const resetAt = (result && result.resetAt) || null;

        cacheSet(username, { data, savedAt, complete, resetAt });

        current = {
          username,
          key,
          data,
          savedAt,
          complete,
          resetAt,
        };

        hideRefreshBar();
        const builtRepos = Array.isArray(data.repos) ? data.repos : [];
        if (!builtRepos.length) {
          renderEmpty(username);
          return;
        }
        renderLoaded({ preserveFilters: refresh });
        applyRepoFromRoute();
      })
      .catch((err) => {
        if (token !== requestToken) return;
        activeAbort = null;
        if (err && err.name === 'AbortError') return;

        const info = {
          code: (err && err.code) || 'network',
          resetAt: (err && err.resetAt) || null,
          username,
        };
        hideRefreshBar();

        if (refresh && previous && previous.data) {
          current = previous;
          toast(tr('refreshFailed', { reason: summarizeError(info) }));
        } else {
          showErrorView(info);
        }
      });
  }

  function cancelLoading() {
    if (currentView !== 'loading') return;
    requestToken++;
    cancelActiveRequest();
    navigateHome({ replace: true });
  }

  function cancelRefresh() {
    if (refreshBar.hidden) return;
    requestToken++;
    cancelActiveRequest();
    hideRefreshBar();
    toast(tr('refreshCancelled'));
  }

  function refreshLoaded() {
    if (currentView !== 'loaded' || !current.key) return;
    beginFetch(current.username, { refresh: true });
  }

  // ---------- filtering ----------

  function cutoffTime() {
    return state.time === 'all' ? 0 : Date.now() - Number(state.time) * 86400000;
  }

  function blob(repo) {
    if (!repo._blob) {
      repo._blob = `${repo.full_name || ''} ${repo.description || ''} ${(repo.topics || []).join(' ')} ${repo.language || ''} ${repo.owner || ''}`.toLowerCase();
    }
    return repo._blob;
  }

  function computeFiltered() {
    const q = state.q.toLowerCase();
    const cutoff = cutoffTime();

    let arr = repos.filter((r) => {
      if (state.group !== 'all' && !(r.tags || []).includes(state.group)) return false;
      if (state.lang !== 'all' && r.language !== state.lang) return false;
      if (cutoff && new Date(r.starred_at).getTime() < cutoff) return false;
      if (q && !blob(r).includes(q)) return false;
      return true;
    });

    const byDate = (key) => (a, b) => (new Date(b[key] || 0)) - (new Date(a[key] || 0));
    switch (state.sort) {
      case 'stars':
        arr.sort((a, b) => b.stars - a.stars);
        break;
      case 'updated':
        arr.sort(byDate('pushed_at'));
        break;
      case 'oldest':
        arr.sort((a, b) => new Date(a.starred_at) - new Date(b.starred_at));
        break;
      default:
        arr.sort(byDate('starred_at'));
    }
    return arr;
  }

  function isFiltered() {
    return state.group !== 'all' || state.lang !== 'all' || !!state.q || state.time !== 'all';
  }

  function tagName(key) {
    const fallback = groupMap.get(key)?.name || key;
    return i18n.groupName(lang, key, fallback);
  }

  // ---------- list ----------

  function repoEl(repo) {
    const el = document.createElement('article');
    el.className = 'repo';
    el.dataset.id = repo.id;
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', tr('repoAria', { name: repo.full_name }));

    const topics = (repo.topics || []).slice(0, 3);
    const metaBits = [];

    if (repo.language) {
      metaBits.push(
        `<span class="lang"><i style="--dot:${langColor(repo.language)}"></i>${escapeHTML(repo.language)}</span>`,
      );
    }
    metaBits.push(
      `<span class="starred-at" title="${escapeAttr(fullDate(repo.starred_at))}">${escapeHTML(tr('starredAt', { time: relTime(repo.starred_at) }))}</span>`,
    );
    for (const t of topics) {
      metaBits.push(`<span class="chip">${escapeHTML(t)}</span>`);
    }
    if (repo.archived) metaBits.push(`<span class="archived-badge">${escapeHTML(tr('archived'))}</span>`);

    const avatar = safeUrl(withAvatarSize(repo.avatar));

    el.innerHTML = `
      <span class="avatar-wrap">
        <span class="avatar-fallback">${escapeHTML(String(repo.name || '').slice(0, 1))}</span>
        ${avatar ? `<img src="${escapeAttr(avatar)}" alt="" width="50" height="50" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      </span>
      <div class="repo-main">
        <div class="repo-top">
          <h3 class="repo-name"><span class="owner">${escapeHTML(repo.owner)}/</span>${escapeHTML(repo.name)}</h3>
          <span class="repo-stars">${SVG.star}${compact(repo.stars)}</span>
        </div>
        <p class="repo-desc">${repo.description ? escapeHTML(repo.description) : `<span class="no-desc">${escapeHTML(tr('noDesc'))}</span>`}</p>
        <div class="repo-meta">${metaBits.join('')}</div>
      </div>
      <span class="repo-arrow" aria-hidden="true">↗</span>`;

    return el;
  }

  function summarizeResult() {
    const parts = [];
    if (state.group !== 'all') parts.push(tagName(state.group));
    if (state.lang !== 'all') parts.push(state.lang);
    if (state.time !== 'all') parts.push(tr(TIME_KEYS[state.time] || 'timeAll'));
    if (state.q) parts.push(`“${escapeHTML(state.q)}”`);

    const prefix = parts.length ? `${parts.join(' · ')} · ` : '';
    resultCount.innerHTML = `${prefix}<b>${nf.format(filtered.length)}</b> ${escapeHTML(tr('resultSuffix'))}`;
    resetFilters.hidden = !isFiltered();
  }

  function applyFilters(reset = true) {
    if (reset) {
      state.shown = BATCH;
      state.rendered = 0;
      list.innerHTML = '';
    }
    filtered = computeFiltered();

    const end = Math.min(state.shown, filtered.length);
    if (end > state.rendered) {
      const frag = document.createDocumentFragment();
      for (let i = state.rendered; i < end; i++) frag.appendChild(repoEl(filtered[i]));
      list.appendChild(frag);
      state.rendered = end;
    }

    const isEmpty = filtered.length === 0;
    empty.hidden = !isEmpty;
    list.hidden = isEmpty;
    listFoot.hidden = isEmpty || state.rendered >= filtered.length;

    if (!listFoot.hidden) {
      const remaining = filtered.length - state.rendered;
      loadMore.textContent = tr('loadMore', { count: Math.min(BATCH, remaining) });
      loadHint.textContent = tr('loadHint', {
        shown: nf.format(state.rendered),
        total: nf.format(filtered.length),
      });
    }

    summarizeResult();
    syncNav();
  }

  function resetAll() {
    state.group = 'all';
    state.lang = 'all';
    state.q = '';
    state.sort = 'recent';
    state.time = 'all';
    search.value = '';
    clearSearch.hidden = true;
    timeFilter.value = 'all';
    renderSortTabs();
    applyFilters(true);
  }

  function scrollToList() {
    const y = listPanel.getBoundingClientRect().top + window.scrollY - 78;
    if (window.scrollY < y - 8) window.scrollTo({ top: y, behavior: 'smooth' });
  }

  // ---------- drawer ----------

  let drawerHideTimer = null;

  function renderDrawer(repo) {
    const homepage = safeUrl(repo.homepage);
    const ghUrl = repoUrl(repo);
    const tags = (repo.tags || []).map((t) => tagName(t));
    const topics = repo.topics || [];

    let homepageHost = '';
    if (homepage) {
      try { homepageHost = new URL(homepage).hostname.replace(/^www\./, ''); } catch {}
    }

    drawerBody.innerHTML = `
      <div class="dw-head">
        ${avatarMarkup(repo, 62, 'dw-avatar')}
        <div>
          <p class="dw-owner">${escapeHTML(repo.owner)}</p>
          <h2 class="dw-title" id="drawerTitle"><a href="${escapeAttr(ghUrl)}" target="_blank" rel="noreferrer">${escapeHTML(repo.name)}</a></h2>
        </div>
      </div>

      ${repo.archived ? `<p class="archived-note">${escapeHTML(tr('drawerArchived'))}</p>` : ''}

      <p class="dw-desc${repo.description ? '' : ' empty-desc'}">${repo.description ? escapeHTML(repo.description) : escapeHTML(tr('drawerNoDesc'))}</p>

      <div class="dw-actions">
        <a class="btn btn-primary" href="${escapeAttr(ghUrl)}" target="_blank" rel="noreferrer">${SVG.github} ${escapeHTML(tr('drawerOpenGh'))}</a>
        ${homepage ? `<a class="btn" href="${escapeAttr(homepage)}" target="_blank" rel="noreferrer">${SVG.external} ${escapeHTML(homepageHost)}</a>` : ''}
        <button class="btn" type="button" data-copy>${SVG.copy} ${escapeHTML(tr('drawerCopyLink'))}</button>
      </div>

      <div class="dw-grid">
        <div class="dw-cell"><b>${compact(Number(repo.stars) || 0)}</b><span>STARS</span></div>
        <div class="dw-cell"><b>${compact(Number(repo.forks) || 0)}</b><span>FORKS</span></div>
        <div class="dw-cell"><b>${compact(Number(repo.issues) || 0)}</b><span>ISSUES</span></div>
        <div class="dw-cell"><b>${repo.language ? escapeHTML(repo.language) : '—'}</b><span>LANGUAGE</span></div>
      </div>

      ${tags.length ? `<section class="dw-section"><h3>${escapeHTML(tr('drawerGroups'))}</h3><div class="dw-topics">${tags.map((t) => `<span class="chip">${escapeHTML(t)}</span>`).join('')}</div></section>` : ''}

      ${topics.length ? `<section class="dw-section"><h3>${escapeHTML(tr('drawerTopics'))}</h3><div class="dw-topics">${topics.map((t) => `<span class="chip">${escapeHTML(t)}</span>`).join('')}</div></section>` : ''}

      <section class="dw-section">
        <h3>${escapeHTML(tr('drawerDetails'))}</h3>
        <dl class="dw-info">
          <div><dt>${escapeHTML(tr('drawerStarredAt'))}</dt><dd>${escapeHTML(fullDate(repo.starred_at))} <span style="color:var(--faint)">· ${escapeHTML(relTime(repo.starred_at))}</span></dd></div>
          <div><dt>${escapeHTML(tr('drawerPushed'))}</dt><dd>${escapeHTML(fullDate(repo.pushed_at))}</dd></div>
          <div><dt>${escapeHTML(tr('drawerCreated'))}</dt><dd>${escapeHTML(fullDate(repo.created_at))}</dd></div>
          <div><dt>${escapeHTML(tr('drawerLicense'))}</dt><dd>${escapeHTML(repo.license || tr('drawerUnlicensed'))}</dd></div>
          ${homepage ? `<div><dt>${escapeHTML(tr('drawerHomepage'))}</dt><dd><a href="${escapeAttr(homepage)}" target="_blank" rel="noreferrer">${escapeHTML(homepageHost)}</a></dd></div>` : ''}
          <div><dt>${escapeHTML(tr('drawerRepo'))}</dt><dd><a href="${escapeAttr(ghUrl)}" target="_blank" rel="noreferrer">${escapeHTML(repo.full_name)}</a></dd></div>
        </dl>
      </section>`;
  }

  function openRepo(repo, trigger) {
    if (drawer.classList.contains('open') && currentRepo && currentRepo.id === repo.id) return;

    currentRepo = repo;
    lastFocus = trigger || document.activeElement;

    renderDrawer(repo);

    clearTimeout(drawerHideTimer);
    drawer.classList.add('open');
    scrim.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    drawer.scrollTop = 0;

    if (current.username) {
      safeReplaceHash(`#u=${encodeURIComponent(current.username)}&repo=${encodeURIComponent(repo.full_name)}`);
    }

    requestAnimationFrame(() => drawerClose.focus({ preventScroll: true }));
  }

  function closeDrawer({ updateHash = true, restoreFocus = true } = {}) {
    if (!drawer.classList.contains('open')) return;
    drawer.classList.remove('open');
    scrim.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    currentRepo = null;

    if (updateHash) {
      if (current.username) {
        safeReplaceHash(`#u=${encodeURIComponent(current.username)}`);
      } else {
        safeReplaceHash('');
      }
    }

    drawerHideTimer = setTimeout(() => {
      drawerBody.innerHTML = '';
    }, 280);

    if (restoreFocus && lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus({ preventScroll: true });
    }
    lastFocus = null;
  }

  function trapFocus(event) {
    if (event.key !== 'Tab' || !drawer.classList.contains('open')) return;
    const focusable = [...drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter((el) => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // ---------- events ----------

  userForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const raw = usernameInput.value.trim();
    if (!raw) {
      userFormError.dataset.key = 'formErrorEmpty';
      userFormError.textContent = tr('formErrorEmpty');
      userFormError.hidden = false;
      usernameInput.focus();
      return;
    }
    const parsed = parseUsernameSafe(raw);
    if (!parsed) {
      userFormError.dataset.key = 'formErrorInvalid';
      userFormError.textContent = tr('formErrorInvalid');
      userFormError.hidden = false;
      usernameInput.focus();
      return;
    }
    userFormError.hidden = true;
    goToUser(parsed);
  });

  usernameInput.addEventListener('input', () => {
    if (!userFormError.hidden) userFormError.hidden = true;
  });

  $('#homeView').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-example]');
    if (!btn) return;
    const name = btn.dataset.example;
    if (!name) return;
    usernameInput.value = name;
    userFormError.hidden = true;
    goToUser(name);
  });

  $('#cancelBtn').addEventListener('click', cancelLoading);
  $('#refreshCancelBtn').addEventListener('click', cancelRefresh);
  $('#refreshBtn').addEventListener('click', refreshLoaded);
  $('#switchUserBtn').addEventListener('click', () => navigateHome());
  $('#retryBtn').addEventListener('click', () => {
    if (!errorState.username) return;
    const parsed = parseUsernameSafe(errorState.username);
    if (parsed) loadUser(parsed, { force: true });
    else navigateHome();
  });
  $('#errorHomeBtn').addEventListener('click', () => navigateHome());
  $('#emptyRefreshBtn').addEventListener('click', () => {
    if (!current.username) return;
    loadUser(current.username, { force: true });
  });
  $('#emptyHomeBtn').addEventListener('click', () => navigateHome());

  $('#skipLink').addEventListener('click', (event) => {
    event.preventDefault();
    if (currentView === 'loaded') {
      list.focus({ preventScroll: true });
      listPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (currentView === 'home') {
      usernameInput.focus();
    } else {
      $('#main').focus({ preventScroll: true });
    }
  });

  groupNav.addEventListener('click', (event) => {
    const item = event.target.closest('[data-group]');
    if (!item) return;
    state.group = item.dataset.group;
    applyFilters(true);
  });

  langNav.addEventListener('click', (event) => {
    const item = event.target.closest('[data-lang]');
    if (!item) return;
    const next = item.dataset.lang;
    state.lang = state.lang === next ? 'all' : next;
    applyFilters(true);
  });

  $('#langBars').addEventListener('click', (event) => {
    const row = event.target.closest('[data-lang]');
    if (!row) return;
    state.lang = state.lang === row.dataset.lang ? 'all' : row.dataset.lang;
    applyFilters(true);
    scrollToList();
  });

  sortTabs.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-sort]');
    if (!tab) return;
    state.sort = tab.dataset.sort;
    renderSortTabs();
    applyFilters(true);
  });

  timeFilter.addEventListener('change', () => {
    state.time = timeFilter.value;
    applyFilters(true);
  });

  $('#randomBtn').addEventListener('click', () => {
    if (!filtered.length) {
      toast(tr('randomNone'));
      return;
    }
    openRepo(filtered[Math.floor(Math.random() * filtered.length)]);
  });

  resetFilters.addEventListener('click', resetAll);
  empty.addEventListener('click', (event) => {
    if (event.target.closest('[data-reset]')) resetAll();
  });

  loadMore.addEventListener('click', () => {
    state.shown += BATCH;
    applyFilters(false);
  });

  list.addEventListener('click', (event) => {
    const el = event.target.closest('.repo');
    if (!el) return;
    const repo = repos.find((r) => String(r.id) === el.dataset.id);
    if (repo) openRepo(repo, el);
  });

  list.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const el = event.target.closest('.repo');
    if (!el) return;
    event.preventDefault();
    const repo = repos.find((r) => String(r.id) === el.dataset.id);
    if (repo) openRepo(repo, el);
  });

  drawerClose.addEventListener('click', () => closeDrawer());
  scrim.addEventListener('click', () => closeDrawer());
  drawer.addEventListener('keydown', trapFocus);
  drawerBody.addEventListener('click', async (event) => {
    if (!event.target.closest('[data-copy]')) return;
    const ok = await copyText(location.href);
    toast(ok ? tr('copied') : tr('copyFailed'));
  });

  let searchTimer = null;
  search.addEventListener('input', () => {
    clearSearch.hidden = !search.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.q = search.value.trim();
      applyFilters(true);
    }, 130);
  });

  clearSearch.addEventListener('click', () => {
    search.value = '';
    clearSearch.hidden = true;
    state.q = '';
    search.focus();
    applyFilters(true);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (drawer.classList.contains('open')) {
        closeDrawer();
        return;
      }
      if (document.activeElement === search) {
        if (search.value) {
          search.value = '';
          clearSearch.hidden = true;
          state.q = '';
          applyFilters(true);
        } else {
          search.blur();
        }
      }
      return;
    }

    const active = document.activeElement;
    const typing = active &&
      (active.tagName === 'INPUT' ||
        active.tagName === 'TEXTAREA' ||
        active.tagName === 'SELECT' ||
        active.isContentEditable);

    if (event.key === '/' && !typing && currentView === 'loaded' && !drawer.classList.contains('open')) {
      event.preventDefault();
      search.focus();
      search.select();
    }
  });

  window.addEventListener('popstate', handleRoute);
  window.addEventListener('hashchange', handleRoute);

  // ---------- boot ----------

  handleRoute();
})();
