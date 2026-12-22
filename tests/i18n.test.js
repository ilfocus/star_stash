'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const i18n = require(path.join(__dirname, '..', 'lib', 'i18n.js'));

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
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

test('module registers itself on StarStash.i18n and exposes LANG_KEY', () => {
  assert.equal(i18n.LANG_KEY, 'starstash-lang');
  assert.equal(globalThis.StarStash.i18n, i18n);
  for (const name of ['getLang', 'setLang', 't', 'groupName', 'dict']) {
    assert.ok(name in i18n, `missing export ${name}`);
  }
});

test('getLang defaults to en for missing, invalid, and broken storage', () => {
  assert.equal(i18n.getLang(null), 'en');
  assert.equal(i18n.getLang(undefined), 'en');
  assert.equal(i18n.getLang({}), 'en');
  assert.equal(i18n.getLang(createMemoryStorage()), 'en');
  assert.equal(i18n.getLang(createMemoryStorage({ 'starstash-lang': 'zh' })), 'zh');
  assert.equal(i18n.getLang(createMemoryStorage({ 'starstash-lang': 'en' })), 'en');
  assert.equal(i18n.getLang(createMemoryStorage({ 'starstash-lang': 'fr' })), 'en');
  assert.equal(i18n.getLang(createMemoryStorage({ 'starstash-lang': '' })), 'en');
  assert.equal(i18n.getLang(createMemoryStorage({ 'starstash-lang': 'ZH' })), 'en');
  const throwing = {
    getItem() {
      throw new Error('storage unavailable');
    }
  };
  assert.equal(i18n.getLang(throwing), 'en');
});

test('setLang writes the choice and never throws on failures', () => {
  const storage = createMemoryStorage();
  assert.equal(i18n.setLang(storage, 'zh'), true);
  assert.equal(storage.getItem('starstash-lang'), 'zh');
  assert.equal(i18n.getLang(storage), 'zh');
  assert.equal(i18n.setLang(storage, 'en'), true);
  assert.equal(storage.getItem('starstash-lang'), 'en');

  const throwing = {
    setItem() {
      throw new Error('quota exceeded');
    }
  };
  assert.doesNotThrow(() => i18n.setLang(throwing, 'zh'));
  assert.equal(i18n.getLang(throwing), 'en');
  assert.doesNotThrow(() => i18n.setLang(null, 'zh'));
});

test('t translates by language and fills placeholders', () => {
  assert.equal(i18n.t('en', 'retry'), 'Retry');
  assert.equal(i18n.t('zh', 'retry'), '重试');
  assert.equal(i18n.t('en', 'loadingTitleUser', { username: 'demo' }), "Fetching demo's stars");
  assert.equal(i18n.t('zh', 'loadingTitleUser', { username: 'demo' }), '正在获取 demo 的收藏');
  assert.equal(i18n.t('en', 'refreshFailed', { reason: 'network' }), 'Refresh failed: network');
  assert.equal(i18n.t('en', 'recentItemMeta', { count: '3', date: ' · Dec 22, 2026' }), '3 stars · Dec 22, 2026');
  assert.equal(i18n.t('en', 'recentItemMeta', { count: '3', date: '' }), '3 stars');
});

test('t returns the key itself for unknown keys and falls back to en for unknown languages', () => {
  assert.equal(i18n.t('en', 'no-such-key'), 'no-such-key');
  assert.equal(i18n.t('zh', 'no-such-key'), 'no-such-key');
  assert.equal(i18n.t('fr', 'retry'), 'Retry');
  assert.equal(i18n.t('en', 'no-such-key', { username: 'demo' }), 'no-such-key');
});

test('groupName maps known keys to localized names and falls back for unknown keys', () => {
  const keys = ['english', 'ai', 'devtools', 'frontend', 'backend', 'data', 'indie', 'resource', 'life', 'security', 'apple', 'other'];
  for (const key of keys) {
    const en = i18n.groupName('en', key, 'Legacy Name');
    const zh = i18n.groupName('zh', key, 'Legacy Name');
    assert.ok(en && en !== 'Legacy Name' && en !== key, `en name for ${key}`);
    assert.ok(zh && zh !== key, `zh name for ${key}`);
  }
  assert.equal(i18n.groupName('en', 'english', '英语学习'), 'English Learning');
  assert.equal(i18n.groupName('zh', 'english', 'Old'), '英语学习');
  assert.equal(i18n.groupName('en', 'other'), 'Other');
  assert.equal(i18n.groupName('zh', 'other'), '其他');
  assert.equal(i18n.groupName('en', 'custom-key', 'Custom'), 'Custom');
  assert.equal(i18n.groupName('en', 'custom-key'), 'custom-key');
  assert.equal(i18n.groupName('zh', 'custom-key', ''), 'custom-key');
});

test('en and zh dictionaries have identical key sets with non-empty strings', () => {
  const enKeys = Object.keys(i18n.dict.en).sort();
  const zhKeys = Object.keys(i18n.dict.zh).sort();
  assert.deepEqual(zhKeys, enKeys);
  assert.ok(enKeys.length > 0);
  for (const key of enKeys) {
    assert.equal(typeof i18n.dict.en[key], 'string', `en.${key} type`);
    assert.equal(typeof i18n.dict.zh[key], 'string', `zh.${key} type`);
    assert.ok(i18n.dict.en[key].trim().length > 0, `en.${key} is empty`);
    assert.ok(i18n.dict.zh[key].trim().length > 0, `zh.${key} is empty`);
  }
});
