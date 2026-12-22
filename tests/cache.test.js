'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const cache = require(path.join(__dirname, '..', 'lib', 'cache.js'));

function entry(overrides) {
  return {
    data: { meta: { count: 1 }, repos: [{ id: 1, name: 'demo' }] },
    savedAt: 1000,
    complete: true,
    resetAt: null,
    ...overrides
  };
}

function createMemoryStorage(options = {}) {
  const limit = options.limit === undefined ? Infinity : options.limit;
  const map = new Map();

  function totalSize() {
    let size = 0;
    for (const [key, value] of map) size += key.length + value.length;
    return size;
  }

  return {
    getItem(key) {
      key = String(key);
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      key = String(key);
      value = String(value);
      const previous = map.has(key) ? map.get(key) : null;
      const nextSize = totalSize()
        - (previous === null ? 0 : key.length + previous.length)
        + key.length + value.length;
      if (nextSize > limit) {
        const error = new Error('quota exceeded');
        error.name = 'QuotaExceededError';
        throw error;
      }
      map.set(key, value);
    },
    removeItem(key) {
      map.delete(String(key));
    },
    key(index) {
      const keys = Array.from(map.keys());
      return index >= 0 && index < keys.length ? keys[index] : null;
    },
    get length() {
      return map.size;
    }
  };
}

// Only implements the three methods named in the design doc.
function createMinimalStorage() {
  const map = new Map();
  return {
    getItem(key) {
      key = String(key);
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(String(key), String(value));
    },
    removeItem(key) {
      map.delete(String(key));
    }
  };
}

function createThrowingStorage() {
  const fail = () => {
    throw new Error('storage is unavailable');
  };
  return {
    getItem: fail,
    setItem: fail,
    removeItem: fail,
    key: fail,
    get length() {
      return fail();
    }
  };
}

test('module registers itself on StarStash.cache', () => {
  assert.equal(typeof cache.create, 'function');
  assert.equal(globalThis.StarStash && globalThis.StarStash.cache, cache);
});

test('null storage: all operations fail safely', () => {
  const store = cache.create(null);
  assert.equal(store.get('octocat'), null);
  assert.equal(store.set('octocat', entry()), false);
  assert.doesNotThrow(() => store.remove('octocat'));
  assert.deepEqual(store.list(), []);
});

test('throwing storage: all operations fail safely without throwing', () => {
  const store = cache.create(createThrowingStorage());
  assert.equal(store.get('octocat'), null);
  assert.equal(store.set('octocat', entry()), false);
  assert.doesNotThrow(() => store.remove('octocat'));
  assert.deepEqual(store.list(), []);
});

test('set/get round-trip, key prefix, and case-insensitive usernames', () => {
  const storage = createMemoryStorage();
  const store = cache.create(storage);

  assert.equal(
    store.set('OctoCat', entry({ savedAt: 1234, complete: false, resetAt: 5678 })),
    true
  );
  assert.equal(typeof storage.getItem('starstash:v1:octocat'), 'string');

  const expected = {
    username: 'OctoCat',
    data: { meta: { count: 1 }, repos: [{ id: 1, name: 'demo' }] },
    savedAt: 1234,
    complete: false,
    resetAt: 5678
  };
  assert.deepEqual(store.get('octocat'), expected);
  assert.deepEqual(store.get('OCTOCAT'), expected);
  assert.equal(store.get('nobody'), null);
});

test('set overwrites an existing user and keeps the latest casing', () => {
  const storage = createMemoryStorage();
  const store = cache.create(storage);

  store.set('MonaLisa', entry({ savedAt: 100 }));
  store.set('monalisa', entry({ savedAt: 200 }));

  assert.equal(store.list().length, 1);
  assert.equal(store.get('MONALISA').savedAt, 200);
  assert.equal(store.get('MONALISA').username, 'monalisa');
});

test('remove removes a user case-insensitively and is safe for missing users', () => {
  const storage = createMemoryStorage();
  const store = cache.create(storage);

  store.set('Hubot', entry());
  store.remove('HUBOT');
  assert.equal(store.get('hubot'), null);
  assert.equal(storage.getItem('starstash:v1:hubot'), null);
  assert.doesNotThrow(() => store.remove('does-not-exist'));
  assert.deepEqual(store.list(), []);
});

test('drops underscore-prefixed fields recursively without mutating input', () => {
  const storage = createMemoryStorage();
  const store = cache.create(storage);
  const original = entry({
    data: {
      meta: { count: 1, _secret: 'should not persist' },
      repos: [
        {
          id: 7,
          name: 'sample-repo',
          _blob: 'search cache',
          nested: { _drop: true, keep: 2 }
        }
      ]
    }
  });

  assert.equal(store.set('octocat', original), true);
  assert.equal(original.data.repos[0]._blob, 'search cache');
  assert.equal(original.data.meta._secret, 'should not persist');

  const raw = storage.getItem('starstash:v1:octocat');
  assert.equal(raw.includes('_blob'), false);
  assert.equal(raw.includes('_secret'), false);
  assert.equal(raw.includes('_drop'), false);

  assert.deepEqual(store.get('octocat').data, {
    meta: { count: 1 },
    repos: [{ id: 7, name: 'sample-repo', nested: { keep: 2 } }]
  });
});

test('list returns most recently saved first with repo count', () => {
  const storage = createMemoryStorage();
  const store = cache.create(storage);

  store.set('first', entry({
    savedAt: 100,
    data: { meta: { count: 99 }, repos: [{ id: 1 }, { id: 2 }] }
  }));
  store.set('second', entry({
    savedAt: 300,
    data: { meta: { count: 1 }, repos: [{ id: 3 }] }
  }));
  store.set('third', entry({
    savedAt: 200,
    data: { repos: [] }
  }));

  assert.deepEqual(store.list(), [
    { username: 'second', savedAt: 300, count: 1 },
    { username: 'third', savedAt: 200, count: 0 },
    { username: 'first', savedAt: 100, count: 2 }
  ]);
});

test('corrupt JSON returns null and removes the key', () => {
  const storage = createMemoryStorage();
  const store = cache.create(storage);

  storage.setItem('starstash:v1:broken', '{not valid json');
  assert.equal(store.get('broken'), null);
  assert.equal(storage.getItem('starstash:v1:broken'), null);

  storage.setItem('starstash:v1:broken2', '{also broken');
  assert.deepEqual(store.list(), []);
  assert.equal(storage.getItem('starstash:v1:broken2'), null);
});

test('list ignores non-starstash keys', () => {
  const storage = createMemoryStorage();
  const store = cache.create(storage);
  storage.setItem('other-app:key', 'hello');

  store.set('octocat', entry({ savedAt: 50 }));
  assert.deepEqual(store.list(), [
    { username: 'octocat', savedAt: 50, count: 1 }
  ]);
});

test('maxUsers evicts the least recently saved other user', () => {
  const storage = createMemoryStorage();
  const store = cache.create(storage, { maxUsers: 2 });

  assert.equal(store.set('one', entry({ savedAt: 10 })), true);
  assert.equal(store.set('two', entry({ savedAt: 20 })), true);
  assert.equal(store.set('three', entry({ savedAt: 30 })), true);

  assert.equal(store.get('one'), null);
  assert.notEqual(store.get('two'), null);
  assert.notEqual(store.get('three'), null);
  assert.deepEqual(store.list().map((item) => item.username), ['three', 'two']);

  // Updating an existing user does not evict anyone.
  assert.equal(store.set('two', entry({ savedAt: 40 })), true);
  assert.deepEqual(store.list().map((item) => item.username), ['two', 'three']);
});

test('defaults to maxUsers = 5', () => {
  const storage = createMemoryStorage();
  const store = cache.create(storage);

  for (let i = 1; i <= 5; i++) {
    assert.equal(store.set('user' + i, entry({ savedAt: i })), true);
  }
  assert.equal(store.set('user6', entry({ savedAt: 6 })), true);

  assert.equal(store.get('user1'), null);
  assert.equal(store.list().length, 5);
});

test('quota exceeded evicts least recently saved other users and retries', () => {
  const makeEntry = (n) => ({
    data: { meta: { count: 1 }, repos: [{ id: n, name: 'r' + n }] },
    savedAt: n,
    complete: true,
    resetAt: null
  });

  // Measure the exact size of two entries using an unlimited storage.
  const probe = createMemoryStorage();
  const probeStore = cache.create(probe);
  probeStore.set('user1', makeEntry(100));
  probeStore.set('user2', makeEntry(200));
  let limit = 0;
  for (let i = 0; i < probe.length; i++) {
    const key = probe.key(i);
    limit += key.length + probe.getItem(key).length;
  }

  const storage = createMemoryStorage({ limit });
  const store = cache.create(storage);

  assert.equal(store.set('user1', makeEntry(100)), true);
  assert.equal(store.set('user2', makeEntry(200)), true);
  assert.equal(store.set('user3', makeEntry(300)), true);

  assert.equal(store.get('user1'), null);
  assert.notEqual(store.get('user2'), null);
  assert.notEqual(store.get('user3'), null);
  assert.deepEqual(store.list().map((item) => item.username), ['user3', 'user2']);
});

test('quota exceeded returns false when entry cannot fit even alone', () => {
  const storage = createMemoryStorage({ limit: 300 });
  const store = cache.create(storage);

  assert.equal(store.set('tiny', entry({
    savedAt: 1,
    data: { repos: [] }
  })), true);

  const huge = 'x'.repeat(500);
  assert.equal(store.set('huge', entry({
    savedAt: 2,
    data: { repos: [{ id: 1, description: huge }] }
  })), false);

  assert.equal(store.get('huge'), null);
});

test('quota failure while updating a user never evicts that same user', () => {
  const storage = createMemoryStorage({ limit: 320 });
  const store = cache.create(storage);

  store.set('alpha', entry({ savedAt: 10, data: { repos: [{ id: 1 }] } }));
  store.set('beta', entry({ savedAt: 20, data: { repos: [{ id: 2 }] } }));

  const bigDescription = 'y'.repeat(120);
  assert.equal(store.set('alpha', entry({
    savedAt: 30,
    data: { repos: [{ id: 1, description: bigDescription }] }
  })), true);

  assert.notEqual(store.get('alpha'), null);
  assert.equal(store.get('beta'), null);
  assert.deepEqual(store.list().map((item) => item.username), ['alpha']);
});

test('works with a minimal storage exposing only getItem/setItem/removeItem', () => {
  const storage = createMinimalStorage();
  const store = cache.create(storage, { maxUsers: 2 });

  assert.equal(store.set('one', entry({ savedAt: 10 })), true);
  assert.equal(store.set('two', entry({ savedAt: 20 })), true);
  assert.equal(store.set('three', entry({ savedAt: 30 })), true);

  assert.equal(store.get('one'), null);
  assert.deepEqual(store.list().map((item) => item.username), ['three', 'two']);

  store.remove('two');
  assert.deepEqual(store.list().map((item) => item.username), ['three']);
});
