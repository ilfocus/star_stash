'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const classify = require('../lib/classify.js');

function makeItem(id, repoOverrides, starredAt = '2026-01-01T00:00:00Z') {
  return {
    starred_at: starredAt,
    repo: Object.assign(
      {
        id,
        name: `demo-${id}`,
        full_name: `tester/demo-${id}`,
        owner: { login: 'tester', avatar_url: 'https://example.test/avatar.png' },
        description: 'a sample project',
        homepage: '',
        language: 'JavaScript',
        topics: [],
        stargazers_count: 10,
        forks_count: 2,
        open_issues_count: 1,
        archived: false,
        license: { spdx_id: 'MIT' },
        created_at: '2025-01-01T00:00:00Z',
        updated_at: '2025-06-01T00:00:00Z',
        pushed_at: '2025-06-02T00:00:00Z',
      },
      repoOverrides
    ),
  };
}

test('module exposes GROUPS and buildData', () => {
  assert.equal(typeof classify, 'object');
  assert.ok(Array.isArray(classify.GROUPS));
  assert.equal(typeof classify.buildData, 'function');
  assert.equal(classify.CLASSIFIER_VERSION, 2);
  assert.equal(classify.GROUPS.length, 11);
  assert.deepEqual(
    classify.GROUPS.map((g) => g.key),
    [
      'english', 'ai', 'devtools', 'frontend', 'backend', 'data',
      'indie', 'resource', 'life', 'security', 'apple',
    ]
  );
  for (const g of classify.GROUPS) {
    assert.equal(typeof g.name, 'string');
    assert.equal(typeof g.icon, 'string');
    assert.ok(Array.isArray(g.keywords) && g.keywords.length > 0);
  }
  // 原脚本关键词原样保留，抽查大小与首尾
  assert.equal(classify.GROUPS[0].keywords.length, 26);
  assert.equal(classify.GROUPS[0].keywords[0], 'english-learning');
  assert.equal(classify.GROUPS[0].keywords.at(-1), '跟读');
  assert.equal(classify.GROUPS[1].keywords.length, 34);
  assert.equal(classify.GROUPS[10].keywords[0], 'ios');
  assert.equal(classify.GROUPS[10].keywords.at(-1), '苹果');
});

test('deduplicates by repo.id, skips missing repo, drops private repos', () => {
  const items = [
    makeItem(1, { name: 'first-copy' }, '2026-01-02T00:00:00Z'),
    makeItem(1, { name: 'second-copy' }, '2026-01-03T00:00:00Z'),
    { starred_at: '2026-01-04T00:00:00Z', repo: null },
    makeItem(2, { name: 'secret', private: true }, '2026-01-05T00:00:00Z'),
    makeItem(3, { name: 'public', private: false }, '2026-01-01T00:00:00Z'),
  ];
  const { meta, repos } = classify.buildData(items, { now: Date.parse('2026-01-10T00:00:00Z') });
  assert.equal(repos.length, 2);
  assert.deepEqual(repos.map((r) => r.id), [1, 3]);
  assert.equal(repos[0].name, 'first-copy');
  assert.equal(meta.count, 2);
});

test('maps repo fields like the old build script', () => {
  const item = makeItem(7, {
    name: 'widget',
    full_name: 'acme/widget',
    owner: null,
    description: '',
    homepage: 'https://widget.example.test',
    language: null,
    topics: ['react', 'cli'],
    stargazers_count: 1234,
    forks_count: 56,
    open_issues_count: 7,
    archived: true,
    license: { spdx_id: 'NOASSERTION' },
    created_at: '2020-01-01T00:00:00Z',
    updated_at: '2021-01-01T00:00:00Z',
    pushed_at: '2022-01-01T00:00:00Z',
  }, '2026-02-03T04:05:06Z');
  const { repos } = classify.buildData([item], { now: 0 });
  const r = repos[0];
  assert.equal(r.id, 7);
  assert.equal(r.name, 'widget');
  assert.equal(r.full_name, 'acme/widget');
  assert.equal(r.owner, 'acme');
  assert.equal(r.avatar, '');
  assert.equal(r.description, '');
  assert.equal(r.homepage, 'https://widget.example.test');
  assert.equal(r.language, '');
  assert.deepEqual(r.topics, ['react', 'cli']);
  assert.equal(r.stars, 1234);
  assert.equal(r.forks, 56);
  assert.equal(r.issues, 7);
  assert.equal(r.archived, true);
  assert.equal(r.license, '');
  assert.equal(r.created_at, '2020-01-01T00:00:00Z');
  assert.equal(r.updated_at, '2021-01-01T00:00:00Z');
  assert.equal(r.pushed_at, '2022-01-01T00:00:00Z');
  assert.equal(r.starred_at, '2026-02-03T04:05:06Z');
  // react（frontend）和 cli（devtools）同分，按 GROUPS 顺序取靠前的 devtools
  assert.deepEqual(r.tags, ['devtools']);
});

test('defaults missing numeric/optional fields and keeps license spdx', () => {
  const item = {
    starred_at: '2026-01-01T00:00:00Z',
    repo: {
      id: 9,
      name: 'bare',
      full_name: 'solo/bare',
      owner: { login: 'solo' },
      license: { spdx_id: 'Apache-2.0' },
    },
  };
  const { repos } = classify.buildData([item], { now: 0 });
  const r = repos[0];
  assert.equal(r.avatar, '');
  assert.equal(r.stars, 0);
  assert.equal(r.forks, 0);
  assert.equal(r.issues, 0);
  assert.equal(r.archived, false);
  assert.equal(r.license, 'Apache-2.0');
  assert.deepEqual(r.topics, []);
  assert.deepEqual(r.tags, ['other']);
});

test('truncates topics to 20 before classification and output', () => {
  const topics = Array.from({ length: 25 }, (_, i) => `topic-${i}`);
  topics[24] = 'react';
  const { repos } = classify.buildData(
    [makeItem(1, { name: 'plain', description: '', language: '', topics })],
    { now: 0 }
  );
  assert.equal(repos[0].topics.length, 20);
  assert.deepEqual(repos[0].tags, ['other']);
});

test('short ascii keywords use word boundaries; CJK uses substring', () => {
  const items = [
    makeItem(1, { name: 'rainy-day', description: '', language: '', topics: [] }),
    makeItem(2, { name: 'click-here', description: '', language: '', topics: [] }),
    makeItem(3, { name: 'ai-helper', description: '', language: '', topics: [] }),
    makeItem(4, { name: 'notes', description: '英语口语练习', language: '', topics: [] }),
    makeItem(5, { name: 'ios-kit', description: '', language: '', topics: [] }),
    makeItem(6, { name: 'curiosity', description: '', language: '', topics: [] }),
  ];
  const { repos } = classify.buildData(items, { now: 0 });
  const byId = new Map(repos.map((r) => [r.id, r.tags]));
  assert.deepEqual(byId.get(1), ['other']);
  // "click-here" 不含独立 cli
  assert.deepEqual(byId.get(2), ['other']);
  assert.deepEqual(byId.get(3), ['ai']);
  assert.deepEqual(byId.get(4), ['english']);
  // ios 是 3 字母 token，边界匹配
  assert.ok(byId.get(5).includes('apple'));
  // curiosity 里没有独立的 ios
  assert.ok(!byId.get(6).includes('apple'));
});

test('assigns one primary category from name, full_name, description, topics and language', () => {
  const items = [
    makeItem(1, {
      name: 'chat-ui',
      full_name: 'acme/chat-ui',
      description: 'vue components for openai',
      language: 'TypeScript',
      topics: ['llm'],
    }),
  ];
  const { repos } = classify.buildData(items, { now: 0 });
  assert.deepEqual(repos[0].tags, ['frontend']);
});

test('prefers strong topic/name signals over incidental description mentions', () => {
  const item = makeItem(1, {
    name: 'ios-design-art-director',
    full_name: 'tester/ios-design-art-director',
    description: 'Design and UI critique for iPhone apps',
    language: '',
    topics: ['swiftui'],
  });
  const { repos } = classify.buildData([item], { now: 0 });
  // frontend 仅在 description 命中 design/ui，apple 命中 name/topic/description
  assert.deepEqual(repos[0].tags, ['apple']);
});

test('pinky-like multi-signal repo gets a single highest-scoring category', () => {
  const item = makeItem(1, {
    name: 'pinky',
    full_name: 'DIYgod/pinky',
    description: 'Let AI use your iPhone or Android phone: any MCP agent from macOS, Windows or Linux',
    language: 'Go',
    topics: ['ai-agent', 'claude-code', 'ios', 'iphone', 'mcp', 'mcp-server', 'phone-automation'],
  });
  const { meta, repos } = classify.buildData([item], { now: 0 });
  assert.deepEqual(repos[0].tags, ['ai']);
  const counts = meta.groups.map((g) => g.count);
  assert.equal(counts.reduce((a, b) => a + b, 0) + meta.otherCount, meta.count);
});

test('metas group counts sum to repository count', () => {
  const items = [
    makeItem(1, { topics: ['react', 'cli'] }),
    makeItem(2, { language: 'Go', topics: ['docker'] }),
    makeItem(3, { name: 'bare-thing', description: '', language: null, topics: [] }),
  ];
  const { meta } = classify.buildData(items, { now: 0 });
  const counts = meta.groups.map((g) => g.count);
  assert.equal(counts.reduce((a, b) => a + b, 0) + meta.otherCount, meta.count);
});

test('sorts repos by starred_at descending', () => {
  const items = [
    makeItem(1, {}, '2026-01-01T00:00:00Z'),
    makeItem(2, {}, '2026-03-01T00:00:00Z'),
    makeItem(3, {}, '2026-02-01T00:00:00Z'),
  ];
  const { repos } = classify.buildData(items, { now: 0 });
  assert.deepEqual(repos.map((r) => r.id), [2, 3, 1]);
});

test('builds meta statistics with now as reference time', () => {
  const now = Date.parse('2026-06-01T00:00:00Z');
  const day = 24 * 3600 * 1000;
  const iso = (ms) => new Date(ms).toISOString();
  const items = [
    makeItem(1, { language: 'JavaScript', stargazers_count: 100, topics: ['react', 'ui'] }, iso(now - 2 * day)),
    makeItem(2, { language: 'JavaScript', stargazers_count: 50, topics: ['react', 'cli'] }, iso(now - 10 * day)),
    makeItem(3, { language: 'Go', stargazers_count: 30, topics: ['docker'] }, iso(now - 20 * day)),
    makeItem(4, { language: null, stargazers_count: 5, topics: [] }, iso(now - 40 * day)),
    makeItem(5, { language: 'Rust', stargazers_count: 7, topics: [] }, iso(now - 7 * day)),
  ];
  const { meta } = classify.buildData(items, { now });
  assert.equal(meta.classifierVersion, classify.CLASSIFIER_VERSION);
  assert.equal(meta.generatedAt, '2026-06-01T00:00:00.000Z');
  assert.equal(meta.count, 5);
  assert.equal(meta.totalStars, 192);
  assert.equal(meta.languages, 3);
  assert.deepEqual(meta.topLanguages, [
    { name: 'JavaScript', count: 2 },
    { name: 'Rust', count: 1 },
    { name: 'Go', count: 1 },
  ]);
  assert.equal(meta.starredLast7d, 1);
  assert.equal(meta.starredLast30d, 4);
  assert.equal(meta.groups.length, 11);
  const counts = Object.fromEntries(meta.groups.map((g) => [g.key, g.count]));
  assert.equal(counts.frontend, 2);
  assert.equal(counts.devtools, 0);
  assert.equal(counts.backend, 1);
  assert.equal(counts.ai, 0);
  assert.equal(meta.otherCount, 2);
  assert.equal(counts.frontend + counts.backend + meta.otherCount, meta.count);
  assert.equal(meta.topics[0].name, 'react');
  assert.equal(meta.topics[0].count, 2);
});

test('topLanguages limited to 8 and topics limited to 24', () => {
  const langs = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10'];
  const topics = Array.from({ length: 30 }, (_, i) => `kw${String(i).padStart(2, '0')}`);
  const items = topics.map((topic, i) =>
    makeItem(i + 1, { language: langs[i % langs.length], topics: [topic] }, '2026-01-01T00:00:00Z')
  );
  const { meta } = classify.buildData(items, { now: 0 });
  assert.equal(meta.languages, 10);
  assert.equal(meta.topLanguages.length, 8);
  assert.ok(meta.topLanguages.every((l) => l.count === 3));
  assert.equal(meta.topics.length, 24);
  assert.ok(meta.topics.every((t) => t.count === 1));
});

test('empty input yields empty repos and zeroed meta', () => {
  const { meta, repos } = classify.buildData([], { now: 123 });
  assert.deepEqual(repos, []);
  assert.equal(meta.generatedAt, new Date(123).toISOString());
  assert.equal(meta.count, 0);
  assert.equal(meta.totalStars, 0);
  assert.equal(meta.languages, 0);
  assert.deepEqual(meta.topLanguages, []);
  assert.equal(meta.starredLast7d, 0);
  assert.equal(meta.starredLast30d, 0);
  assert.deepEqual(meta.topics, []);
  assert.equal(meta.otherCount, 0);
  assert.equal(meta.groups.length, 11);
  assert.ok(meta.groups.every((g) => g.count === 0));
});

test('defaults now to Date.now()', () => {
  const before = Date.now();
  const { meta } = classify.buildData([makeItem(1)]);
  const after = Date.now();
  const generated = Date.parse(meta.generatedAt);
  assert.ok(generated >= before && generated <= after);
});
