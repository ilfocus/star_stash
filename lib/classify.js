(function (root) {
  'use strict';

  const GROUPS = [
    {
      key: 'english',
      name: '英语学习',
      icon: 'language',
      keywords: [
        'english-learning', 'learn-english', 'learning-english', 'english-study',
        'english-ebooks', 'use-english', '英语学习', '学英语', '用英语', '英语听说',
        '英语口语', '英语单词', '背单词', 'vocabulary', '单词', '口语', 'pronunciation',
        'ielts', '雅思', 'toefl', '托福', '四六级', 'esl', 'language-learning',
        '语言学习', '跟读',
      ],
    },
    {
      key: 'ai',
      name: 'AI & LLM',
      icon: 'spark',
      keywords: [
        'ai', 'llm', 'gpt', 'chatgpt', 'agent', 'agents', 'openai', 'claude', 'anthropic',
        'deepseek', 'gemini', 'ollama', 'rag', 'embedding', 'diffusion', 'machine-learning',
        'deep-learning', 'neural', 'transformer', 'mcp', 'prompt', 'copilot', 'whisper',
        'tts', 'asr', 'model', 'models', 'inference', 'fine-tuning', 'lora', 'vllm',
        'artificial-intelligence', '人工智能', '大模型',
      ],
    },
    {
      key: 'devtools',
      name: '开发工具',
      icon: 'terminal',
      keywords: [
        'cli', 'terminal', 'shell', 'vim', 'neovim', 'editor', 'ide', 'developer-tools',
        'productivity', 'automation', 'workflow', 'macos', 'dotfiles', 'raycast', 'alfred',
        'homebrew', 'git', 'zsh', 'bash', 'tmux', 'tool', 'tools', 'utility', 'utilities',
        '效率', '工具', 'mac', '快捷', 'launcher', 'desktop-app', 'electron', 'tauri',
      ],
    },
    {
      key: 'frontend',
      name: '前端 & 设计',
      icon: 'layout',
      keywords: [
        'react', 'vue', 'svelte', 'nextjs', 'nuxt', 'angular', 'css', 'tailwind', 'html',
        'javascript', 'typescript', 'ui', 'ux', 'design', 'animation', 'canvas', 'three',
        'webgl', 'webgpu', 'icon', 'icons', 'font', 'figma', 'component', 'components',
        'frontend', 'web', 'website', 'landing-page', 'shadcn',
      ],
    },
    {
      key: 'backend',
      name: '后端 & 运维',
      icon: 'server',
      keywords: [
        'backend', 'server', 'docker', 'kubernetes', 'k8s', 'database', 'sql', 'redis',
        'postgres', 'postgresql', 'mysql', 'nginx', 'linux', 'devops', 'self-hosted',
        'homelab', 'proxy', 'vpn', 'api', 'microservice', 'cloud', 'serverless',
        'deploy', 'infra', 'infrastructure', 'storage', '集群', '部署',
      ],
    },
    {
      key: 'data',
      name: '数据 & 算法',
      icon: 'chart',
      keywords: [
        'algorithm', 'algorithms', 'data-structure', 'data-structures', 'leetcode',
        'data', 'analytics', 'visualization', 'chart', 'charts', 'statistics', 'pandas',
        'numpy', 'spark', 'etl', 'scraping', 'crawler', 'spider', '算法', '数据结构', '爬虫',
      ],
    },
    {
      key: 'indie',
      name: '独立开发 & 副业',
      icon: 'rocket',
      keywords: [
        'indie', 'indie-hacker', 'saas', 'boilerplate', 'starter', 'template', 'monetization',
        'business', 'marketing', 'seo', 'payment', 'stripe', 'launch', 'product',
        'startup', 'side-project', '副业', '赚钱', '出海', '创业', '商业化',
      ],
    },
    {
      key: 'resource',
      name: '资源 & 教程',
      icon: 'book',
      keywords: [
        'awesome', 'tutorial', 'tutorials', 'book', 'books', 'guide', 'course', 'courses',
        'learning', 'roadmap', 'interview', 'cheatsheet', 'examples', 'docs', 'documentation',
        'education', '教程', '学习', '指南', '面试', '知识', '笔记', 'wiki',
      ],
    },
    {
      key: 'life',
      name: '生活 & 趣味',
      icon: 'coffee',
      keywords: [
        'game', 'games', 'music', 'video', 'photo', 'image', 'images', 'media', 'reading',
        'ebook', 'ebooks', 'fitness', 'health', 'travel', 'cooking', 'wallpaper', 'emoji',
        'fun', 'art', 'movie', 'tv', 'anime', '音乐', '视频', '游戏', '壁纸', '生活', '趣味',
      ],
    },
    {
      key: 'security',
      name: '安全 & 网络',
      icon: 'shield',
      keywords: [
        'security', 'hacking', 'pentest', 'osint', 'firewall', 'network', 'wireshark',
        'malware', 'cve', 'exploit', 'privacy', 'crypto', 'encryption', 'reverse-engineering',
        '网络安全', '安全', '渗透', '加密',
      ],
    },
    {
      key: 'apple',
      name: 'Apple 生态',
      icon: 'apple',
      keywords: [
        'ios', 'swift', 'swiftui', 'objective-c', 'xcode', 'appkit', 'uikit', 'iphone',
        'ipad', 'watchos', 'mac-app', 'app-store', 'cocoapods', 'spm', '苹果',
      ],
    },
  ];

  const CLASSIFIER_VERSION = 2;

  // Each keyword counts once at the strongest field it appears in.
  const FIELD_WEIGHTS = {
    name: 3,
    topics: 3,
    language: 2,
    description: 1,
  };

  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matchers = GROUPS.map((g) => ({
    key: g.key,
    patterns: g.keywords.map((kw) => {
      const k = kw.toLowerCase();
      // Short tokens need word boundaries; CJK and long phrases use plain includes.
      if (k.length <= 3 && /^[a-z0-9-]+$/.test(k)) {
        return new RegExp(`(^|[^a-z0-9])${escapeRe(k)}([^a-z0-9]|$)`, 'i');
      }
      return new RegExp(escapeRe(k), 'i');
    }),
  }));

  function pickPrimary(fields) {
    let primary = 'other';
    let bestScore = 0;
    let bestHits = 0;

    for (const matcher of matchers) {
      let score = 0;
      let hits = 0;
      for (const pattern of matcher.patterns) {
        let weight = 0;
        for (const field of fields) {
          if (field.weight > weight && pattern.test(field.text)) weight = field.weight;
        }
        if (weight > 0) {
          score += weight;
          hits += 1;
        }
      }
      // Ties keep the earlier category in GROUPS order.
      if (score > bestScore || (score === bestScore && hits > bestHits)) {
        bestScore = score;
        bestHits = hits;
        primary = matcher.key;
      }
    }

    return primary;
  }

  function buildData(items, options) {
    const opts = options || {};
    const now = opts.now == null ? Date.now() : opts.now;
    const list = items || [];

    const seen = new Set();
    const repos = [];

    for (const item of list) {
      const repo = item.repo;
      if (!repo || repo.private === true || seen.has(repo.id)) continue;
      seen.add(repo.id);

      const topics = Array.isArray(repo.topics) ? repo.topics.slice(0, 20) : [];
      const primary = pickPrimary([
        { weight: FIELD_WEIGHTS.name, text: [repo.name || '', repo.full_name || ''].join(' ') },
        { weight: FIELD_WEIGHTS.topics, text: topics.join(' ') },
        { weight: FIELD_WEIGHTS.language, text: repo.language || '' },
        { weight: FIELD_WEIGHTS.description, text: repo.description || '' },
      ]);
      const tags = [primary];

      repos.push({
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        owner: repo.owner?.login || repo.full_name.split('/')[0],
        avatar: repo.owner?.avatar_url || '',
        description: repo.description || '',
        homepage: repo.homepage || '',
        language: repo.language || '',
        topics,
        stars: repo.stargazers_count || 0,
        forks: repo.forks_count || 0,
        issues: repo.open_issues_count || 0,
        archived: !!repo.archived,
        license: repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? repo.license.spdx_id : '',
        created_at: repo.created_at,
        updated_at: repo.updated_at,
        pushed_at: repo.pushed_at,
        starred_at: item.starred_at,
        tags,
      });
    }

    repos.sort((a, b) => new Date(b.starred_at) - new Date(a.starred_at));

    const week = 7 * 24 * 3600 * 1000;
    const month = 30 * 24 * 3600 * 1000;

    const langCounts = new Map();
    const groupCounts = new Map();
    const topicCounts = new Map();
    let totalStars = 0;
    for (const r of repos) {
      totalStars += r.stars;
      if (r.language) langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
      for (const t of r.tags) groupCounts.set(t, (groupCounts.get(t) || 0) + 1);
      for (const t of r.topics) topicCounts.set(t, (topicCounts.get(t) || 0) + 1);
    }

    const languages = [...langCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const topics = [...topicCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 24);

    const meta = {
      classifierVersion: CLASSIFIER_VERSION,
      generatedAt: new Date(now).toISOString(),
      count: repos.length,
      totalStars,
      languages: languages.length,
      topLanguages: languages.slice(0, 8),
      starredLast7d: repos.filter((r) => now - new Date(r.starred_at) < week).length,
      starredLast30d: repos.filter((r) => now - new Date(r.starred_at) < month).length,
      groups: GROUPS.map((g) => ({
        key: g.key,
        name: g.name,
        icon: g.icon,
        count: groupCounts.get(g.key) || 0,
      })),
      otherCount: groupCounts.get('other') || 0,
      topics,
    };

    return { meta, repos };
  }

  const api = { GROUPS, CLASSIFIER_VERSION, buildData };
  root.StarStash = root.StarStash || {};
  root.StarStash.classify = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
