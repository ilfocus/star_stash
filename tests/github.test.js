'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const github = require('../lib/github.js');

// 所有测试数据均为虚构，不请求真实 api.github.com。
function makeResponse(body, { status = 200, headers = {} } = {}) {
  const h = new Headers();
  for (const [key, value] of Object.entries(headers)) h.set(key, String(value));
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: h,
    async json() {
      return body;
    }
  };
}

function starItem(id, starredAt = '2026-01-01T00:00:00Z') {
  return {
    starred_at: starredAt,
    repo: {
      id,
      name: `demo-repo-${id}`,
      full_name: `example/demo-repo-${id}`
    }
  };
}

function linkHeader({ next, last } = {}) {
  const parts = [];
  const base = 'https://api.github.com/user/0000/starred?per_page=100&page=';
  if (next != null) parts.push(`<${base}${next}>; rel="next"`);
  if (last != null) parts.push(`<${base}${last}>; rel="last"`);
  return parts.join(', ');
}

function assertErrorCode(promise, code) {
  return assert.rejects(promise, (err) => {
    assert.equal(err.code, code);
    return true;
  });
}

test('模块挂载到全局 StarStash.github 并支持 require', () => {
  assert.ok(globalThis.StarStash);
  assert.equal(globalThis.StarStash.github, github);
  assert.equal(typeof github.parseUsername, 'function');
  assert.equal(typeof github.fetchStars, 'function');
});

test('parseUsername 接受各种合法输入', () => {
  assert.equal(github.parseUsername('demo-user'), 'demo-user');
  assert.equal(github.parseUsername('@demo-user'), 'demo-user');
  assert.equal(github.parseUsername('github.com/demo-user'), 'demo-user');
  assert.equal(github.parseUsername('www.github.com/demo-user'), 'demo-user');
  assert.equal(
    github.parseUsername('https://github.com/demo-user?tab=stars'),
    'demo-user'
  );
  assert.equal(github.parseUsername('https://github.com/stars/demo-user'), 'demo-user');
  assert.equal(github.parseUsername('  https://github.com/demo-user/  '), 'demo-user');
  assert.equal(github.parseUsername('http://github.com/demo-user'), 'demo-user');
  assert.equal(github.parseUsername('github.com/stars/demo-user?tab=stars'), 'demo-user');
  assert.equal(github.parseUsername('A'.repeat(39)), 'A'.repeat(39));
  assert.equal(github.parseUsername('a-1-b'), 'a-1-b');
});

test('parseUsername 拒绝非法输入、其他域名和多余路径', () => {
  for (const input of [
    null,
    undefined,
    123,
    {},
    '',
    '   ',
    '@',
    '@@demo-user',
    'demo user',
    '-demo-user',
    'demo_user',
    'demo.user',
    'A'.repeat(40),
    'gitlab.com/demo-user',
    'https://gitlab.com/demo-user',
    'https://github.com.evil.example/demo-user',
    'https://evil.example/github.com/demo-user',
    'https://gist.github.com/demo-user',
    'https://api.github.com/users/demo-user',
    'github.com',
    'github.com/',
    'https://github.com/',
    'https://github.com/demo-user/repos',
    'https://github.com/stars/demo-user/lists',
    'ftp://github.com/demo-user',
    'demo-user/repo',
    'mailto:demo@example.com',
    'name@example.com'
  ]) {
    assert.equal(github.parseUsername(input), null, `应拒绝 ${JSON.stringify(input)}`);
  }
});

test('fetchStars 拒绝非法用户名且不发起请求', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return makeResponse([]);
  };
  for (const bad of ['', 'bad name', '-lead', 'A'.repeat(40), null, undefined]) {
    await assertErrorCode(github.fetchStars(bad, { fetchImpl }), 'invalid-username');
  }
  assert.equal(calls, 0);
});

test('fetchStars 单页：URL、请求头、进度和返回值', async () => {
  const calls = [];
  const progress = [];
  const page = [starItem(1), starItem(2)];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return makeResponse(page);
  };

  const result = await github.fetchStars('demo-user', {
    fetchImpl,
    onProgress: (info) => progress.push(info)
  });

  assert.deepEqual(result, { items: page, complete: true, resetAt: null });
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    'https://api.github.com/users/demo-user/starred?per_page=100&page=1'
  );
  const headers = calls[0].init.headers;
  const accept = typeof headers.get === 'function' ? headers.get('accept') : headers.Accept;
  assert.equal(accept, 'application/vnd.github.star+json');
  assert.equal(calls[0].init.signal, undefined);
  assert.deepEqual(progress, [{ page: 1, totalPages: null, count: 2 }]);
});

test('fetchStars 空收藏也返回 complete: true', async () => {
  const fetchImpl = async () => makeResponse([]);
  const result = await github.fetchStars('empty-user', { fetchImpl });
  assert.deepEqual(result, { items: [], complete: true, resetAt: null });
});

test('fetchStars 按 Link 串行分页并累计 count', async () => {
  const calls = [];
  const progress = [];
  const pages = [
    makeResponse([starItem(1), starItem(2)], {
      headers: { link: linkHeader({ next: 2, last: 3 }) }
    }),
    makeResponse([starItem(3), starItem(4)], {
      headers: { link: `<https://api.github.com/user/0000/starred?per_page=100&page=3>; rel="next"` }
    }),
    makeResponse([starItem(5)], {
      headers: { link: `<https://api.github.com/user/0000/starred?per_page=100&page=2>; rel="prev"` }
    })
  ];
  let active = 0;
  let maxActive = 0;
  const fetchImpl = async (url, init) => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    calls.push(url);
    const response = pages[calls.length - 1];
    await Promise.resolve();
    active -= 1;
    return response;
  };

  const result = await github.fetchStars('demo-user', {
    fetchImpl,
    onProgress: (info) => progress.push(info)
  });

  assert.equal(calls.length, 3);
  assert.deepEqual(
    calls.map((url) => new URL(url).searchParams.get('page')),
    ['1', '2', '3']
  );
  assert.equal(maxActive, 1);
  assert.deepEqual(result.items.map((item) => item.repo.id), [1, 2, 3, 4, 5]);
  assert.equal(result.complete, true);
  assert.equal(result.resetAt, null);
  assert.deepEqual(progress, [
    { page: 1, totalPages: 3, count: 2 },
    { page: 2, totalPages: 3, count: 4 },
    { page: 3, totalPages: 3, count: 5 }
  ]);
});

test('fetchStars 达到 maxPages 且还有下一页时返回部分结果', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    return makeResponse([starItem(calls.length)], {
      headers: { link: linkHeader({ next: calls.length + 1, last: 10 }) }
    });
  };

  const result = await github.fetchStars('demo-user', { fetchImpl, maxPages: 2 });

  assert.equal(calls.length, 2);
  assert.deepEqual(result, { items: [starItem(1), starItem(2)], complete: false, resetAt: null });
});

test('fetchStars maxPages 足够时仍为 complete: true', async () => {
  const fetchImpl = async () =>
    makeResponse([starItem(1)], { headers: { link: linkHeader({ last: 1 }) } });
  const result = await github.fetchStars('demo-user', { fetchImpl, maxPages: 1 });
  assert.deepEqual(result, { items: [starItem(1)], complete: true, resetAt: null });
});

test('fetchStars 第 1 页 404 抛出 not-found', async () => {
  const fetchImpl = async () => makeResponse({ message: 'Not Found' }, { status: 404 });
  await assertErrorCode(github.fetchStars('missing-demo', { fetchImpl }), 'not-found');
});

test('fetchStars 第 1 页 403 限流：x-ratelimit-reset 秒转毫秒', async () => {
  const fetchImpl = async () =>
    makeResponse(
      { message: 'API rate limit exceeded' },
      {
        status: 403,
        headers: {
          'x-ratelimit-remaining': '0',
          'x-ratelimit-reset': '1900000000'
        }
      }
    );
  await assert.rejects(github.fetchStars('demo-user', { fetchImpl }), (err) => {
    assert.equal(err.code, 'rate-limited');
    assert.equal(err.resetAt, 1900000000000);
    return true;
  });
});

test('fetchStars 第 1 页 429 + retry-after 限流', async () => {
  const before = Date.now();
  const fetchImpl = async () =>
    makeResponse({ message: 'Too Many Requests' }, { status: 429, headers: { 'retry-after': '30' } });
  const after = Date.now();
  await assert.rejects(github.fetchStars('demo-user', { fetchImpl }), (err) => {
    assert.equal(err.code, 'rate-limited');
    assert.ok(err.resetAt >= before + 30000, 'resetAt 不早于 now + 30s');
    assert.ok(err.resetAt <= after + 30000 + 1000, 'resetAt 不晚于 now + 30s（含容差）');
    return true;
  });
});

test('fetchStars 403 但不是限流时抛 server', async () => {
  const fetchImpl = async () =>
    makeResponse(
      { message: 'Forbidden' },
      { status: 403, headers: { 'x-ratelimit-remaining': '55' } }
    );
  await assertErrorCode(github.fetchStars('demo-user', { fetchImpl }), 'server');
});

test('fetchStars 第 1 页 5xx 抛 server', async () => {
  const fetchImpl = async () => makeResponse({ message: 'oops' }, { status: 500 });
  await assertErrorCode(github.fetchStars('demo-user', { fetchImpl }), 'server');
});

test('fetchStars 第 1 页网络错误抛 network', async () => {
  const fetchImpl = async () => {
    throw new TypeError('Failed to fetch');
  };
  await assertErrorCode(github.fetchStars('demo-user', { fetchImpl }), 'network');
});

test('fetchStars 第 1 页响应不是数组抛 server', async () => {
  const fetchImpl = async () => makeResponse({ message: 'unexpected' });
  await assertErrorCode(github.fetchStars('demo-user', { fetchImpl }), 'server');
});

test('fetchStars 第 2 页限流返回已拿到的部分并附 resetAt', async () => {
  const fetchImpl = async (url) => {
    if (url.endsWith('page=1')) {
      return makeResponse([starItem(1), starItem(2)], {
        headers: { link: linkHeader({ next: 2, last: 5 }) }
      });
    }
    return makeResponse(
      { message: 'API rate limit exceeded' },
      {
        status: 403,
        headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800000000' }
      }
    );
  };

  const result = await github.fetchStars('demo-user', { fetchImpl });
  assert.deepEqual(result, {
    items: [starItem(1), starItem(2)],
    complete: false,
    resetAt: 1800000000000
  });
});

test('fetchStars 第 2 页网络错误返回部分结果，resetAt 为 null', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) {
      return makeResponse([starItem(1)], { headers: { link: linkHeader({ next: 2, last: 3 }) } });
    }
    throw new TypeError('Failed to fetch');
  };

  const result = await github.fetchStars('demo-user', { fetchImpl });
  assert.deepEqual(result, { items: [starItem(1)], complete: false, resetAt: null });
  assert.equal(calls, 2);
});

test('fetchStars 第 2 页服务端错误返回部分结果', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) {
      return makeResponse([starItem(1)], { headers: { link: linkHeader({ next: 2, last: 3 }) } });
    }
    return makeResponse({ message: 'boom' }, { status: 502 });
  };

  const result = await github.fetchStars('demo-user', { fetchImpl });
  assert.deepEqual(result, { items: [starItem(1)], complete: false, resetAt: null });
});

test('fetchStars 第 2 页 404 抛 not-found', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) {
      return makeResponse([starItem(1)], { headers: { link: linkHeader({ next: 2, last: 3 }) } });
    }
    return makeResponse({ message: 'Not Found' }, { status: 404 });
  };
  await assertErrorCode(github.fetchStars('demo-user', { fetchImpl }), 'not-found');
});

test('fetchStars 已取消的 signal 直接抛 AbortError 且不请求', async () => {
  const controller = new AbortController();
  controller.abort();
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return makeResponse([]);
  };
  await assert.rejects(
    github.fetchStars('demo-user', { fetchImpl, signal: controller.signal }),
    (err) => {
      assert.equal(err.name, 'AbortError');
      return true;
    }
  );
  assert.equal(calls, 0);
});

test('fetchStars 分页中途取消抛 AbortError，不返回部分结果', async () => {
  const controller = new AbortController();
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return makeResponse([starItem(1)], { headers: { link: linkHeader({ next: 2, last: 3 }) } });
  };
  await assert.rejects(
    github.fetchStars('demo-user', {
      fetchImpl,
      signal: controller.signal,
      onProgress: () => controller.abort()
    }),
    (err) => {
      assert.equal(err.name, 'AbortError');
      return true;
    }
  );
  assert.equal(calls, 1);
});

test('fetchStars 下方 fetch 抛 AbortError 时不当作网络错误返回部分结果', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) {
      return makeResponse([starItem(1)], { headers: { link: linkHeader({ next: 2, last: 3 }) } });
    }
    const err = new Error('The operation was aborted');
    err.name = 'AbortError';
    throw err;
  };
  await assert.rejects(github.fetchStars('demo-user', { fetchImpl }), (err) => {
    assert.equal(err.name, 'AbortError');
    return true;
  });
});

test('默认 fetch 以 root 为 this 调用，避免浏览器 Illegal invocation', async () => {
  const originalFetch = globalThis.fetch;
  let capturedThis = null;
  let capturedUrl = null;
  globalThis.fetch = function (url) {
    capturedThis = this;
    capturedUrl = url;
    return Promise.resolve(makeResponse([]));
  };
  try {
    const result = await github.fetchStars('demo-user');
    assert.equal(capturedThis, globalThis);
    assert.equal(
      capturedUrl,
      'https://api.github.com/users/demo-user/starred?per_page=100&page=1'
    );
    assert.deepEqual(result, { items: [], complete: true, resetAt: null });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
