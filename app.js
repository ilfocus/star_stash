(() => {
  'use strict';

  const DATA = window.STARSTASH_DATA;
  const $ = (sel, root = document) => root.querySelector(sel);

  if (!DATA) {
    document.body.insertAdjacentHTML(
      'afterbegin',
      '<p style="padding:24px;font:14px sans-serif">数据文件 <code>data/repos.js</code> 没有加载成功，请先运行 <code>bash scripts/refresh.sh</code>。</p>',
    );
    return;
  }

  const { meta, repos } = DATA;
  const BATCH = 60;

  const nf = new Intl.NumberFormat('zh-CN');
  const rtf = new Intl.RelativeTimeFormat('zh-CN', { numeric: 'auto' });

  const SORTS = [
    { key: 'recent', label: '最近 Star' },
    { key: 'stars', label: '星数最高' },
    { key: 'updated', label: '最近更新' },
    { key: 'oldest', label: '最早 Star' },
  ];

  const TIME_LABELS = { all: '全部时间', 7: '近 7 天', 30: '近 30 天', 365: '近一年' };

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

  const groupMap = new Map(meta.groups.map((g) => [g.key, g]));
  if (meta.otherCount) groupMap.set('other', { key: 'other', name: '其他', icon: 'other', count: meta.otherCount });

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
    return `https://github.com/${repo.full_name.split('/').map(encodeURIComponent).join('/')}`;
  }

  function withAvatarSize(url) {
    if (!url) return '';
    return `${url}${url.includes('?') ? '&' : '?'}s=96`;
  }

  function compact(n) {
    if (n >= 1e8) return `${(n / 1e8).toFixed(1).replace(/\.0$/, '')} 亿`;
    if (n >= 1e4) return `${(n / 1e4).toFixed(1).replace(/\.0$/, '')} 万`;
    return nf.format(n);
  }

  function fullDate(iso) {
    if (!iso) return '—';
    return new Date(iso)
      .toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
      .replace(/\//g, '-');
  }

  function relTime(iso) {
    if (!iso) return '';
    const diff = new Date(iso).getTime() - Date.now();
    const abs = Math.abs(diff);
    const units = [
      ['year', 31536000000], ['month', 2592000000], ['week', 604800000],
      ['day', 86400000], ['hour', 3600000], ['minute', 60000],
    ];
    for (const [unit, ms] of units) {
      if (abs >= ms) return rtf.format(Math.round(diff / ms), unit);
    }
    return '刚刚';
  }

  function langColor(name) {
    return LANG_COLORS[name] || 'var(--faint)';
  }

  function icon(key) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[key] || ICONS.other}</svg>`;
  }

  function tagName(key) {
    return groupMap.get(key)?.name || key;
  }

  function avatarMarkup(repo, size, extraClass = '') {
    const url = safeUrl(withAvatarSize(repo.avatar));
    const fallback = escapeHTML(repo.name.slice(0, 1));
    return `<span class="${extraClass || 'avatar-wrap'}">
      <span class="avatar-fallback">${fallback}</span>
      ${url ? `<img src="${escapeAttr(url)}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
    </span>`;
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

  let filtered = [];
  let currentRepo = null;
  let lastFocus = null;

  // ---------- static UI ----------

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

  function renderHeaderStats() {
    $('#headCount').textContent = nf.format(meta.count);
    $('#statCount').textContent = nf.format(meta.count);
    $('#statStars').textContent = compact(meta.totalStars);
    $('#statLangs').textContent = meta.languages;
    $('#statWeek').textContent = `+${meta.starredLast7d}`;
    search.placeholder = `搜索 ${nf.format(meta.count)} 个收藏…`;
    const snapshot = fullDate(meta.generatedAt);
    $('#snapshotDate').textContent = snapshot;
    $('#footDate').textContent = snapshot;
  }

  function renderGroupNav() {
    const items = [
      { key: 'all', name: '全部收藏', icon: 'all', count: meta.count },
      ...meta.groups.filter((g) => g.count > 0),
    ];
    if (meta.otherCount) items.push({ key: 'other', name: '其他', icon: 'other', count: meta.otherCount });

    groupNav.innerHTML = items
      .map(
        (g) => `<button class="nav-item${state.group === g.key ? ' active' : ''}" data-group="${escapeAttr(g.key)}">
          ${icon(g.icon)}<span class="nav-name">${escapeHTML(g.name)}</span><span class="count">${nf.format(g.count)}</span>
        </button>`,
      )
      .join('');
  }

  function renderLangNav() {
    const items = [
      { name: 'all', label: '全部语言', count: meta.count },
      ...meta.topLanguages.map((l) => ({ name: l.name, label: l.name, count: l.count })),
    ];
    langNav.innerHTML = items
      .map((l) =>
        l.name === 'all'
          ? `<button class="nav-item${state.lang === 'all' ? ' active' : ''}" data-lang="all">
              ${icon('language')}<span class="nav-name">全部语言</span><span class="count">${nf.format(l.count)}</span>
            </button>`
          : `<button class="nav-item${state.lang === l.name ? ' active' : ''}" data-lang="${escapeAttr(l.name)}">
              <span class="lang-dot" style="--dot:${langColor(l.name)}"></span>
              <span class="nav-name">${escapeHTML(l.label)}</span><span class="count">${nf.format(l.count)}</span>
            </button>`,
      )
      .join('');
  }

  function renderSortTabs() {
    sortTabs.innerHTML = SORTS.map(
      (s) => `<button class="tab${state.sort === s.key ? ' active' : ''}" role="tab" aria-selected="${state.sort === s.key}" data-sort="${s.key}">${s.label}</button>`,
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
      const m = map.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (m) m.count++;
    }
    const max = Math.max(1, ...months.map((m) => m.count));
    $('#rhythmChart').innerHTML = months
      .map((m) => {
        const h = Math.max(2, Math.round((m.count / max) * 62));
        const cls = m.count === 0 ? '' : m.count === max ? 'has max' : 'has';
        return `<span class="rhythm-bar ${cls}" style="height:${h}px" title="${m.label} · ${m.count} 个"></span>`;
      })
      .join('');
    $('#rhythmTotal').textContent = nf.format(months.reduce((sum, m) => sum + m.count, 0));
    $('#rhythmStart').textContent = months[0].label;
    $('#rhythmEnd').textContent = months[11].label;
  }

  function renderLangBars() {
    const max = meta.topLanguages[0]?.count || 1;
    $('#langBars').innerHTML = meta.topLanguages
      .slice(0, 6)
      .map(
        (l) => `<button class="lang-row" data-lang="${escapeAttr(l.name)}" title="筛选 ${escapeAttr(l.name)}">
          <span class="lang-dot" style="--dot:${langColor(l.name)}"></span>
          <span class="lang-name">${escapeHTML(l.name)}</span>
          <span class="lang-count">${nf.format(l.count)}</span>
          <span class="lang-bar"><i style="width:${((l.count / max) * 100).toFixed(1)}%"></i></span>
        </button>`,
      )
      .join('');
  }

  // ---------- filtering ----------

  function cutoffTime() {
    return state.time === 'all' ? 0 : Date.now() - Number(state.time) * 86400000;
  }

  function blob(repo) {
    if (!repo._blob) {
      repo._blob = `${repo.full_name} ${repo.description} ${repo.topics.join(' ')} ${repo.language} ${repo.owner}`.toLowerCase();
    }
    return repo._blob;
  }

  function computeFiltered() {
    const q = state.q.toLowerCase();
    const cutoff = cutoffTime();

    let arr = repos.filter((r) => {
      if (state.group !== 'all' && !r.tags.includes(state.group)) return false;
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

  // ---------- list ----------

  function repoEl(repo) {
    const el = document.createElement('article');
    el.className = 'repo';
    el.dataset.id = repo.id;
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', `查看 ${repo.full_name} 的详情`);

    const topics = repo.topics.slice(0, 3);
    const metaBits = [];

    if (repo.language) {
      metaBits.push(
        `<span class="lang"><i style="--dot:${langColor(repo.language)}"></i>${escapeHTML(repo.language)}</span>`,
      );
    }
    metaBits.push(
      `<span class="starred-at" title="${escapeAttr(fullDate(repo.starred_at))}">${escapeHTML(relTime(repo.starred_at))}收藏</span>`,
    );
    for (const t of topics) {
      metaBits.push(`<span class="chip">${escapeHTML(t)}</span>`);
    }
    if (repo.archived) metaBits.push('<span class="archived-badge">已归档</span>');

    const avatar = safeUrl(withAvatarSize(repo.avatar));

    el.innerHTML = `
      <span class="avatar-wrap">
        <span class="avatar-fallback">${escapeHTML(repo.name.slice(0, 1))}</span>
        ${avatar ? `<img src="${escapeAttr(avatar)}" alt="" width="50" height="50" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      </span>
      <div class="repo-main">
        <div class="repo-top">
          <h3 class="repo-name"><span class="owner">${escapeHTML(repo.owner)}/</span>${escapeHTML(repo.name)}</h3>
          <span class="repo-stars">${SVG.star}${compact(repo.stars)}</span>
        </div>
        <p class="repo-desc">${repo.description ? escapeHTML(repo.description) : '<span class="no-desc">暂无简介</span>'}</p>
        <div class="repo-meta">${metaBits.join('')}</div>
      </div>
      <span class="repo-arrow" aria-hidden="true">↗</span>`;

    return el;
  }

  function summarizeResult() {
    const parts = [];
    if (state.group !== 'all') parts.push(tagName(state.group));
    if (state.lang !== 'all') parts.push(state.lang);
    if (state.time !== 'all') parts.push(TIME_LABELS[state.time]);
    if (state.q) parts.push(`“${escapeHTML(state.q)}”`);

    const prefix = parts.length ? `${parts.join(' · ')} · ` : '';
    resultCount.innerHTML = `${prefix}<b>${nf.format(filtered.length)}</b> 个收藏`;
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
      loadMore.textContent = `再看 ${Math.min(BATCH, remaining)} 个`;
      loadHint.textContent = `已显示 ${nf.format(state.rendered)} / ${nf.format(filtered.length)}`;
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

  function openRepo(repo, trigger) {
    currentRepo = repo;
    lastFocus = trigger || document.activeElement;

    const homepage = safeUrl(repo.homepage);
    const ghUrl = repoUrl(repo);
    const tags = repo.tags.map((t) => tagName(t));
    const topics = repo.topics;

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

      ${repo.archived ? '<p class="archived-note">这个项目已归档，作者不再维护。</p>' : ''}

      <p class="dw-desc${repo.description ? '' : ' empty-desc'}">${repo.description ? escapeHTML(repo.description) : '这个项目还没有写简介。'}</p>

      <div class="dw-actions">
        <a class="btn btn-primary" href="${escapeAttr(ghUrl)}" target="_blank" rel="noreferrer">${SVG.github} 在 GitHub 打开</a>
        ${homepage ? `<a class="btn" href="${escapeAttr(homepage)}" target="_blank" rel="noreferrer">${SVG.external} ${escapeHTML(homepageHost)}</a>` : ''}
        <button class="btn" type="button" data-copy>${SVG.copy} 复制链接</button>
      </div>

      <div class="dw-grid">
        <div class="dw-cell"><b>${compact(repo.stars)}</b><span>STARS</span></div>
        <div class="dw-cell"><b>${compact(repo.forks)}</b><span>FORKS</span></div>
        <div class="dw-cell"><b>${compact(repo.issues)}</b><span>ISSUES</span></div>
        <div class="dw-cell"><b>${repo.language ? escapeHTML(repo.language) : '—'}</b><span>LANGUAGE</span></div>
      </div>

      ${tags.length ? `<section class="dw-section"><h3>所属分区</h3><div class="dw-topics">${tags.map((t) => `<span class="chip">${escapeHTML(t)}</span>`).join('')}</div></section>` : ''}

      ${topics.length ? `<section class="dw-section"><h3>Topics</h3><div class="dw-topics">${topics.map((t) => `<span class="chip">${escapeHTML(t)}</span>`).join('')}</div></section>` : ''}

      <section class="dw-section">
        <h3>详情</h3>
        <dl class="dw-info">
          <div><dt>收藏于</dt><dd>${escapeHTML(fullDate(repo.starred_at))} <span style="color:var(--faint)">· ${escapeHTML(relTime(repo.starred_at))}</span></dd></div>
          <div><dt>最近推送</dt><dd>${escapeHTML(fullDate(repo.pushed_at))}</dd></div>
          <div><dt>创建时间</dt><dd>${escapeHTML(fullDate(repo.created_at))}</dd></div>
          <div><dt>许可证</dt><dd>${escapeHTML(repo.license || '未标注')}</dd></div>
          ${homepage ? `<div><dt>主页</dt><dd><a href="${escapeAttr(homepage)}" target="_blank" rel="noreferrer">${escapeHTML(homepageHost)}</a></dd></div>` : ''}
          <div><dt>仓库</dt><dd><a href="${escapeAttr(ghUrl)}" target="_blank" rel="noreferrer">${escapeHTML(repo.full_name)}</a></dd></div>
        </dl>
      </section>`;

    clearTimeout(drawerHideTimer);
    drawer.classList.add('open');
    scrim.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    drawer.scrollTop = 0;

    try {
      history.replaceState(null, '', `#repo=${encodeURIComponent(repo.full_name)}`);
    } catch {}

    requestAnimationFrame(() => drawerClose.focus({ preventScroll: true }));
  }

  function closeDrawer() {
    if (!drawer.classList.contains('open')) return;
    drawer.classList.remove('open');
    scrim.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    currentRepo = null;

    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {}

    drawerHideTimer = setTimeout(() => {
      drawerBody.innerHTML = '';
    }, 280);

    if (lastFocus && typeof lastFocus.focus === 'function') {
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

  // ---------- theme ----------

  function applyTheme(theme, persist) {
    document.documentElement.dataset.theme = theme;
    themeToggle.innerHTML = theme === 'dark' ? SVG.sun : SVG.moon;
    const label = theme === 'dark' ? '切换浅色模式' : '切换深色模式';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.title = label;
    if (persist) {
      try { localStorage.setItem('starstash-theme', theme); } catch {}
    }
  }

  const storedTheme = (() => {
    try { return localStorage.getItem('starstash-theme'); } catch { return null; }
  })();
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(storedTheme || systemTheme, false);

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
    }, 1800);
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

  // ---------- events ----------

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
      toast('当前筛选下没有可翻的项目');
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

  drawerClose.addEventListener('click', closeDrawer);
  scrim.addEventListener('click', closeDrawer);
  drawer.addEventListener('keydown', trapFocus);
  drawerBody.addEventListener('click', async (event) => {
    if (!event.target.closest('[data-copy]')) return;
    const ok = await copyText(location.href);
    toast(ok ? '链接已复制' : '复制失败，请手动复制地址栏');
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

  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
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

    const typing = document.activeElement &&
      (document.activeElement.tagName === 'INPUT' ||
        document.activeElement.tagName === 'TEXTAREA' ||
        document.activeElement.tagName === 'SELECT' ||
        document.activeElement.isContentEditable);

    if (event.key === '/' && !typing) {
      event.preventDefault();
      search.focus();
      search.select();
    }
  });

  window.addEventListener('popstate', () => {
    const repo = repoFromHash();
    if (repo) openRepo(repo);
    else closeDrawer();
  });

  function repoFromHash() {
    const match = location.hash.match(/^#repo=(.+)$/);
    if (!match) return null;
    let fullName = '';
    try { fullName = decodeURIComponent(match[1]); } catch { return null; }
    return repos.find((r) => r.full_name === fullName) || null;
  }

  // ---------- boot ----------

  renderHeaderStats();
  renderGroupNav();
  renderLangNav();
  renderSortTabs();
  renderRhythm();
  renderLangBars();
  applyFilters(true);

  const deepLinked = repoFromHash();
  if (deepLinked) {
    setTimeout(() => openRepo(deepLinked), 260);
  }
})();
